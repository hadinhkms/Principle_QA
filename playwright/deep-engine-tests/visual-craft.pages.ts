const SVG_BOX = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#334155"/></svg>');

const VN_PROSE =
  'Hệ thống kiểm thử tự động đánh giá phân cấp thị giác, độ rộng dòng chữ và khoảng cách dòng cho văn bản tiếng Việt có dấu nhằm đảm bảo người dùng đọc thoải mái trên mọi kích thước màn hình.';

export const CLEAN_LANDING_HTML = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><style>
  body { margin: 0; font: 16px/1.6 system-ui, sans-serif; color: #0f172a; padding: 16px; }
  header nav { display: flex; gap: 12px; flex-wrap: wrap; }
  h1 { font-size: 32px; margin: 16px 0 8px; }
  h2 { font-size: 22px; margin: 16px 0 8px; }
  .prose { max-width: 65ch; line-height: 1.6; }
  .gallery { display: flex; gap: 12px; flex-wrap: wrap; }
  .gallery img.thumb { width: 140px; height: 90px; border-radius: 12px; }
  .gallery img.avatar { width: 36px; height: 36px; border-radius: 50%; }
  .card { width: 260px; min-height: 96px; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px; }
  .pulse { transition: transform 300ms ease; }
  @media (prefers-reduced-motion: reduce) { .pulse { transition: opacity 120ms ease; animation: none; } }
</style></head><body>
  <header><nav id="top-nav"><a href="#a">Tổng quan</a><a href="#b">Tính năng</a><a href="#c">Bảng giá</a><button type="button">Bắt đầu</button></nav></header>
  <main>
    <h1 id="hero-title">Nền tảng kiểm thử thị giác</h1>
    <h2 id="sub-title">Chuẩn bố cục và khả năng đọc</h2>
    <span aria-hidden="true"><h4 style="display:none">Hidden skip</h4></span>
    <p id="clean-prose" class="prose">${VN_PROSE}</p>
    <div id="clean-gallery" class="gallery" data-craft-group="cards">
      <img class="thumb" src="${SVG_BOX}" alt="Mẫu 1" />
      <img class="thumb" src="${SVG_BOX}" alt="Mẫu 2" />
      <img class="avatar" src="${SVG_BOX}" alt="Ảnh đại diện" />
    </div>
    <div id="single-card" class="card"><div class="pulse">Thẻ đơn hợp lệ</div></div>
  </main>
</body></html>`;

export const SLOP_LANDING_HTML = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><style>
  @keyframes wobble { from { transform: translateX(0); } to { transform: translateX(12px); } }
  body { margin: 0; font: 16px/1.2 system-ui, sans-serif; padding: 16px; }
  header nav { display: flex; gap: 8px; flex-wrap: wrap; }
  h1 { font-size: 20px; }
  h2 { font-size: 26px; }
  .wide-prose { width: 1200px; line-height: 1.1; height: 22px; overflow: hidden; }
  .gallery { display: flex; gap: 12px; }
  .sharp { width: 140px; height: 90px; border-radius: 0px; }
  .pill { width: 140px; height: 90px; border-radius: 20px; }
  .outer-card, .inner-card { width: 260px; min-height: 100px; border: 1px solid #94a3b8; border-radius: 12px; padding: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.12); }
  .inner-card { width: 220px; min-height: 84px; }
  .noisy-motion { animation: wobble 800ms infinite; }
</style></head><body>
  <header><nav id="bloated-nav">
    <a href="#1">M1</a><a href="#2">M2</a><a href="#3">M3</a><a href="#4">M4</a>
    <a href="#5">M5</a><a href="#6">M6</a><a href="#7">M7</a><a href="#8">M8</a><a href="#9">M9</a>
  </nav></header>
  <main>
    <h1 id="small-h1">Tiêu đề chính nhỏ hơn H2</h1>
    <h2 id="big-h2">Tiêu đề phụ quá cỡ</h2>
    <h4 id="skipped-h4">Nhảy cấp từ H2 lên H4</h4>
    <p id="slop-prose" class="wide-prose">${VN_PROSE}</p>
    <div id="mixed-gallery" class="gallery" data-craft-group="mixed">
      <img class="sharp" src="${SVG_BOX}" alt="Góc vuông" />
      <img class="pill" src="${SVG_BOX}" alt="Bo tròn lớn" />
    </div>
    <div id="outer-card" class="outer-card"><div id="inner-card" class="inner-card">Card lồng card</div></div>
    <div id="noisy-anim" class="noisy-motion">Chuyển động bỏ qua reduced-motion</div>
  </main>
</body></html>`;

export const WORKSPACE_CAD_VN_HTML = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><style>
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  body { margin: 0; font: 15px/1.55 system-ui, sans-serif; }
  nav { display: flex; gap: 6px; padding: 8px; }
  h1, h2 { font-size: 18px; margin: 4px 0; }
  main, aside { border: 1px solid #cbd5e1; padding: 12px; }
  .panel-card { width: 240px; min-height: 90px; border: 1px solid #94a3b8; padding: 8px; }
  .hud-overlay { position: fixed; z-index: 40; top: 12px; right: 12px; width: 220px; min-height: 90px; border: 1px solid #64748b; }
  .hud-card { width: 200px; min-height: 84px; border: 1px solid #94a3b8; }
  .vn-note { max-width: 62ch; line-height: 1.55; }
  .asset-grid { display: flex; gap: 8px; }
  .asset-grid img.cad-thumb { width: 120px; height: 80px; border-radius: 0px; }
  .asset-grid img.user-avatar { width: 40px; height: 40px; border-radius: 50%; }
  .spinner { width: 24px; height: 24px; animation: spin 900ms linear infinite; }
  .fade-hint { transition: opacity 120ms ease; }
</style></head><body>
  <nav id="studio-toolbar">
    <button>Chọn</button><button>Di chuyển</button><button>Xoay</button><button>Thu phóng</button>
    <button>Cắt</button><button>Khóa</button><button>Lưới</button><button>Bắt điểm</button><button>Xuất</button>
  </nav>
  <aside id="inspector"><p>Đoạn ghi chú dài trong aside bỏ qua kiểm prose: ${VN_PROSE}</p></aside>
  <main id="cad-shell">
    <h1 id="doc-title">Bản vẽ CAD 01</h1>
    <h2 id="layer-title">Thuộc tính lớp</h2>
    <p id="vn-workspace-prose" class="vn-note">${VN_PROSE}</p>
    <div id="asset-group" class="asset-grid" data-craft-group="assets">
      <img class="cad-thumb" src="${SVG_BOX}" alt="Asset 1" />
      <img class="cad-thumb" src="${SVG_BOX}" alt="Asset 2" />
      <img class="user-avatar" src="${SVG_BOX}" alt="Tác giả" />
    </div>
    <div class="panel-card">Panel hợp lệ trong workspace shell</div>
    <div role="dialog" aria-modal="true" class="panel-card"><div class="hud-card">Card trong dialog portal</div></div>
    <div class="hud-overlay"><div class="hud-card">Card trong overlay z-index cao</div></div>
    <div role="progressbar" aria-busy="true" class="spinner"></div>
    <div class="fade-hint">Fade opacity 120ms</div>
    <canvas width="200" height="120"></canvas>
  </main>
</body></html>`;

export const EMPTY_H1_ONLY_HTML = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><style>
  body { margin: 0; font: 16px/1.6 system-ui, sans-serif; padding: 16px; }
  h1 { font-size: 28px; }
</style></head><body>
  <main><h1 id="only-h1">Bảng điều khiển trống</h1><p>Chưa có dữ liệu.</p></main>
</body></html>`;
