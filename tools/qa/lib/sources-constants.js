'use strict';

// Nới khuôn heading: chấp nhận ##..#####, và dấu ngăn là `:` `-` `–` `—` hoặc không có.
// `\s{0,3}` và `#{2,6}`: CommonMark cho phép heading thụt lề tới 3 dấu cách và tới cấp 6.
const RE_AC_HEADING = /^\s{0,3}#{2,6}\s*(AC-\d{3,})\b\s*[:\-–—]?\s*(.*?)\s*$/;
const RE_TC_HEADING = /^\s{0,3}#{2,6}\s*(TC-\d{3,})\b\s*[:\-–—]?\s*(.*?)\s*$/;
const RE_ID_NEAR_MISS = /^\s{0,3}#{2,6}\s*((?:AC|TC|REQ)[-_]?\d+)\b/i;
const RE_ID_CANONICAL = /^(AC|TC|REQ)-\d{3,}$/;
const RE_TC_AC_TITLE = /^(TC-\d{3,})\s*-\s*(AC-\d{3,})\b/;
const RE_REQ_ID = /^REQ-\d{3,}$/;
const RE_TC_ID = /TC-\d{3,}/;
const RE_TC_ID_GLOBAL = /TC-\d{3,}/g;
const RE_REQ_TAG = /^@?REQ-\d{3,}$/;
const RE_SETUP_FILE = /\.setup\.(spec\.)?[jt]sx?$/;

const AUTOMATION_ALIASES = new Map([
  ['yes', 'Yes'], ['co', 'Yes'], ['có', 'Yes'], ['done', 'Yes'],
  ['no', 'No'], ['khong', 'No'], ['không', 'No'], ['manual', 'No'],
  ['thu cong', 'No'], ['thủ công', 'No'], ['n/a', 'No'],
  ['candidate', 'Candidate'], ['ung vien', 'Candidate'], ['ứng viên', 'Candidate'],
  ['planned', 'Candidate'], ['todo', 'Candidate'],
]);

const ASYNC_MATCHERS = new Set([
  'toBeVisible', 'toBeHidden', 'toHaveText', 'toContainText', 'toBeEnabled',
  'toBeDisabled', 'toHaveValue', 'toHaveValues', 'toBeChecked', 'toHaveCount',
  'toHaveAttribute', 'toHaveURL', 'toHaveTitle', 'toBeAttached', 'toBeInViewport',
  'toBeFocused', 'toBeEmpty', 'toBeEditable', 'toHaveClass', 'toHaveId',
  'toHaveCSS', 'toHaveJSProperty', 'toHaveScreenshot', 'toHaveAccessibleName',
  'toHaveAccessibleDescription', 'toHaveRole', 'toPass',
]);

const NAVIGATION_MATCHERS = new Set(['toHaveURL', 'toHaveTitle']);
const WEAK_EXISTENCE_MATCHERS = new Set(['toBeDefined', 'toBeTruthy']);

const VERIFIED_UI_HELPERS = new Set([
  'expectNoHorizontalScroll',
  'expectNoHorizontalOverflow',
  'expectNoTextOverflow',
  'expectPairwiseNoOverlap',
  'expectNoOverlap',
  'expectContainedIn',
  'expectContainedWithin',
  'expectNotOccluded',
  'expectInteractiveA11y',
  'expectResponsiveIntegrity',
  'expectNoBrokenImages',
  'expectMaxLengthEnforced',
]);

const VERIFIED_GUARD_HELPERS = new Set([
  'expectIdempotentSubmit',
  'expectSafeXssRender',
  'expectStatePersistence',
  'expectBoundaryRejected',
  'expectPerformanceBudget',
  'expectNetworkFaultRecovery',
  'expectMultiTabConcurrency',
  'expectApiSchemaContract',
  'expectBolaForbidden',
  'expectMassAssignmentIgnored',
  'expectIdempotentApiMutation',
]);

const VERIFIED_FIXTURE_HELPERS = new Set(['expectExpectedError']);
const VERIFIED_TRACKING_HELPERS = new Set(['expectMixpanelEvent', 'expectNoMixpanelEvent']);

const VERIFIED_DEEP_HELPERS = new Set([
  ...VERIFIED_UI_HELPERS,
  ...VERIFIED_GUARD_HELPERS,
  ...VERIFIED_FIXTURE_HELPERS,
  ...VERIFIED_TRACKING_HELPERS,
]);

const KNOWN_NON_NAVIGATION_MATCHERS = new Set([
  'toBeVisible', 'toBeHidden', 'toHaveText', 'toContainText', 'toBeEnabled',
  'toBeDisabled', 'toHaveValue', 'toHaveValues', 'toBeChecked', 'toHaveCount',
  'toHaveAttribute', 'toBeAttached', 'toBeInViewport', 'toBeFocused',
  'toBeEmpty', 'toBeEditable', 'toHaveClass', 'toHaveId', 'toHaveCSS',
  'toHaveJSProperty', 'toHaveScreenshot', 'toHaveAccessibleName',
  'toHaveAccessibleDescription', 'toHaveRole', 'toPass', 'toBeOK',
  'toBe', 'toEqual', 'toStrictEqual', 'toContain', 'toContainEqual',
  'toHaveLength', 'toBeTruthy', 'toBeFalsy', 'toBeNull', 'toBeUndefined',
  'toBeDefined', 'toBeNaN', 'toBeInstanceOf', 'toBeGreaterThan',
  'toBeGreaterThanOrEqual', 'toBeLessThan', 'toBeLessThanOrEqual',
  'toBeCloseTo', 'toMatch', 'toMatchObject', 'toHaveProperty',
  'toThrow', 'toThrowError',
]);

const PLAYWRIGHT_SAFE_CALL_WHITELIST = new Set([
  'goto', 'reload', 'goBack', 'goForward', 'setContent', 'bringToFront', 'close',
  'isClosed', 'pause', 'setViewportSize', 'viewportSize', 'setExtraHTTPHeaders',
  'setDefaultTimeout', 'setDefaultNavigationTimeout', 'addInitScript',
  'addScriptTag', 'addStyleTag', 'exposeFunction', 'exposeBinding',
  'route', 'unroute', 'unrouteAll', 'routeFromHAR', 'continue', 'fulfill',
  'abort', 'fallback', 'screenshot', 'pdf', 'video',
  'locator', 'getByRole', 'getByText', 'getByLabel', 'getByPlaceholder',
  'getByAltText', 'getByTitle', 'getByTestId', 'frameLocator', 'frame', 'frames',
  'mainFrame', 'contentFrame', 'ownerFrame', 'first', 'last', 'nth', 'filter',
  'and', 'or', 'describe',
  'click', 'dblclick', 'tap', 'fill', 'type', 'press', 'pressSequentially',
  'clear', 'check', 'uncheck', 'setChecked', 'selectOption', 'setInputFiles',
  'focus', 'blur', 'hover', 'dragTo', 'scrollIntoViewIfNeeded', 'dispatchEvent',
  'down', 'up', 'move', 'wheel', 'insertText',
  'waitForURL', 'waitForLoadState', 'waitForSelector', 'waitForFunction',
  'waitForTimeout', 'waitForEvent', 'waitForRequest', 'waitForResponse', 'waitFor',
  'evaluate', 'evaluateHandle', 'evaluateAll',
  'title', 'url', 'content', 'innerText', 'textContent', 'innerHTML',
  'inputValue', 'getAttribute', 'isVisible', 'isHidden', 'isEnabled',
  'isDisabled', 'isChecked', 'isEditable', 'count', 'all', 'allInnerTexts',
  'allTextContents', 'boundingBox',
  'context', 'page', 'pages', 'browser', 'newPage', 'newContext',
  'cookies', 'addCookies', 'clearCookies', 'storageState', 'grantPermissions',
  'clearPermissions', 'setGeolocation', 'setOffline',
  'request', 'fetch', 'get', 'post', 'put', 'delete', 'patch', 'head', 'dispose',
  'json', 'text', 'body', 'headers', 'headersArray', 'status', 'statusText', 'ok',
  'requireEnv', 'trim', 'toLowerCase', 'toUpperCase', 'slice', 'substring',
  'replace', 'replaceAll', 'split', 'join', 'includes', 'startsWith', 'endsWith',
  'match', 'exec', 'padStart', 'padEnd', 'charAt', 'indexOf', 'lastIndexOf',
  'map', 'forEach', 'find', 'findIndex', 'some', 'every', 'reduce', 'flat',
  'flatMap', 'push', 'pop', 'shift', 'unshift', 'concat', 'sort', 'reverse',
  'keys', 'values', 'entries', 'from', 'isArray', 'parse', 'stringify', 'now',
  'floor', 'ceil', 'round', 'max', 'min', 'abs', 'random', 'toString', 'valueOf',
  'log', 'warn', 'error', 'debug', 'info',
  'String', 'Number', 'Boolean', 'Array', 'Object', 'Date', 'RegExp', 'Error',
  'URL', 'URLSearchParams', 'Map', 'Set', 'Promise', 'resolve', 'reject', 'race',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent',
  'decodeURIComponent', 'encodeURI', 'decodeURI', 'setTimeout', 'clearTimeout',
]);

const SAFE_STANDALONE_CALLS = new Set([
  'requireEnv', 'String', 'Number', 'Boolean', 'Array', 'Object', 'Date',
  'RegExp', 'Error', 'URL', 'URLSearchParams', 'Map', 'Set', 'Promise',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent',
  'decodeURIComponent', 'encodeURI', 'decodeURI', 'setTimeout', 'clearTimeout',
]);

const JS_CONTROL_KEYWORDS = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'await',
  'typeof', 'void', 'delete', 'throw', 'case', 'new', 'async', 'yield',
]);

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'case', 'throw', 'typeof', 'void', 'delete', 'in',
  'instanceof', 'of', 'await', 'yield', 'new', 'else', 'do',
]);

const REGEX_PRECEDING_PUNCT = new Set([
  '(', '[', '{', ',', ';', ':', '?', '=', '!', '&', '|', '^', '~',
  '+', '-', '*', '%', '/', '<', '>',
]);

const SAFE_EXPECT_HELPERS = new Set([
  'any', 'anything', 'arrayContaining', 'objectContaining',
  'stringContaining', 'stringMatching', 'closeTo',
]);

module.exports = {
  RE_AC_HEADING,
  RE_TC_HEADING,
  RE_ID_NEAR_MISS,
  RE_ID_CANONICAL,
  RE_TC_AC_TITLE,
  RE_REQ_ID,
  RE_TC_ID,
  RE_TC_ID_GLOBAL,
  RE_REQ_TAG,
  RE_SETUP_FILE,
  AUTOMATION_ALIASES,
  ASYNC_MATCHERS,
  NAVIGATION_MATCHERS,
  WEAK_EXISTENCE_MATCHERS,
  VERIFIED_UI_HELPERS,
  VERIFIED_GUARD_HELPERS,
  VERIFIED_TRACKING_HELPERS,
  VERIFIED_DEEP_HELPERS,
  KNOWN_NON_NAVIGATION_MATCHERS,
  PLAYWRIGHT_SAFE_CALL_WHITELIST,
  SAFE_STANDALONE_CALLS,
  JS_CONTROL_KEYWORDS,
  REGEX_PRECEDING_KEYWORDS,
  REGEX_PRECEDING_PUNCT,
  SAFE_EXPECT_HELPERS,
};
