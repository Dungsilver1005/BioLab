// Shared presentation of the existing onion reducer state; no dispatch/scoring.
export const ONION_MESSAGES = Object.freeze({ READY: 'Chọn kẹp lấy mẫu, sau đó chọn củ hành để bắt đầu.', OK: 'Thao tác đúng. Tiếp tục theo hướng dẫn.', COMPLETED: 'Hoàn thành! Quan sát được hình dạng gần chữ nhật và thành tế bào trên sơ đồ.', ALREADY_COMPLETED: 'Lượt thực hành đã hoàn thành. Tạo lượt mới để thử lại.', WRONG_TOOL_TARGET: 'Dụng cụ hoặc vị trí chưa đúng bước. Hãy xem gợi ý bên dưới.', NOT_MOUNTED: 'Hãy chuẩn bị tiêu bản và đặt lên kính trước.', FOCUS_FIRST: 'Hãy lấy nét ở vật kính hiện tại trước khi tiếp tục.', START_LOW: 'Tăng lần lượt từ 4× lên 10×, rồi mới lên 40×.', USE_FINE_FOCUS: 'Ở vật kính 10× hoặc 40×, hãy dùng chỉnh tinh.' });
export const ONION_HINTS = Object.freeze(['Dùng kẹp → củ hành để lấy lớp biểu bì mỏng.', 'Chọn mẫu biểu bì → lam kính.', 'Chọn ống nhỏ nước → lam kính.', 'Chọn lamen → lam kính để phủ mẫu.', 'Chọn tiêu bản → kính hiển vi.', 'Lấy nét ở 4×. Thử tăng lần lượt lên 10× và 40×, rồi quan sát.']);
export function onionScopeCaption(snapshot) {
  const { step, objective, focused } = snapshot.state.data;
  return step < 5 ? 'Chưa có tiêu bản trên kính' : `${objective}× · Tổng độ phóng đại ${objective * 10}× · ${focused ? 'Đã lấy nét: thấy thành tế bào' : 'Chưa lấy nét: ảnh mờ'}`;
}
export function drawOnionScope(canvas, snapshot, availableWidth, ctx = canvas.getContext('2d')) {
    if (!snapshot || !ctx) return;
    const { step, objective, focused } = snapshot.state.data;
    const size = Math.max(180, Math.min(360, availableWidth - 24));
    const dpr = Math.min((canvas.ownerDocument?.defaultView?.devicePixelRatio ?? globalThis.devicePixelRatio ?? 1), 2);
    canvas.width = size * dpr; canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 5, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = step === 5 ? '#f3e4c2' : '#dce6dd'; ctx.fillRect(0, 0, size, size);
    if (step === 5) {
      ctx.filter = focused ? 'none' : 'blur(7px)';
      const width = objective === 4 ? size / 5 : objective === 10 ? size / 3 : size * .7;
      const height = width * .45;
      ctx.strokeStyle = '#92704a'; ctx.lineWidth = 2.5;
      for (let row = -1; row < size / height + 1; row++) {
        for (let col = -1; col < size / width + 1; col++) {
          const x = col * width + (row % 2) * width / 2;
          ctx.fillStyle = (row + col) % 2 ? '#f4e2bb' : '#ecdbb4';
          ctx.beginPath(); ctx.roundRect(x + 3, row * height + 2, width - 6, height - 4, 8); ctx.fill(); ctx.stroke();
        }
      }
    }
    ctx.restore(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 5, 0, Math.PI * 2); ctx.strokeStyle = '#264c3c'; ctx.lineWidth = 8; ctx.stroke();
  }
