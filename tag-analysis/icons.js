// app do breno: the icons of "exportar", in one place.
// Shared by the analysis (page.html) and by the simulations (a content script, before simulations.js).

const EXPORT_ICONS = (() => {
  const arrow = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const file = (color, mark) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" style="stroke:${color}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5"/>${mark}</svg>`;
  return {
    export: arrow('M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14'),
    import: arrow('M12 15V4M7.500 8.500 12 4l4.500 4.500M5 20h14'), // the same one, the other way
    pdf: file('#E62D2D', '<path d="M8.500 12.500h7M8.500 16h4.500"/>'),
    xlsx: file('#529952', '<path d="M8 11.500h8v6.500H8zM12 11.500V18M8 14.750h8"/>'),
    csv: file('var(--muted)', '<path d="M8.500 12.500h.01M12 12.500h.01M15.500 12.500h.01M8.500 16.500h.01M12 16.500h.01M15.500 16.500h.01" stroke-width="2.200"/>'),
  };
})();

// the app's icons for the types of movement, 16 by 16, and their colours
const TYPE_ICONS = {
  Entrada: { color: '#529952', d: 'M8 0C12.4183 3.69692e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C3.69692e-07 3.58172 3.58172 3.86258e-07 8 0ZM6 8.55469V5H4V12H11V10H7.45703L12.2676 5.17285L10.8398 3.75293L6 8.55469Z' },
  Saida: { color: '#E62D2D', d: 'M8 0C12.4183 -3.86258e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C-3.86258e-07 3.58172 3.58172 3.86258e-07 8 0ZM5 4V6H8.54297L3.73242 10.8271L5.16016 12.2471L10 7.44531V11H12V4H5Z' },
  Diario: { color: '#EC4899', d: 'M8 6L8.2041 6.01074C9.21278 6.113 10 6.96435 10 8C10 9.10457 9.10457 10 8 10H7V6H8ZM8 0C12.4183 -3.86258e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C6.44552e-07 3.58172 3.58172 3.86258e-07 8 0ZM5 4V12H8L8.20605 11.9951C10.3194 11.8879 12 10.14 12 8C12 5.79086 10.2091 4 8 4H5Z' },
  Economia: { color: '#84CC16', d: 'M8 0C12.4183 0 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0ZM5 4V12H11V10H7V9H10V7H7V6H11V4H5Z' },
  Cartao: { color: '#7C3AED', d: 'M8 0C12.4183 7.39383e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 7.72516e-07 12.4183 0 8C7.39384e-07 3.58172 3.58172 7.72516e-07 8 0ZM8 4C5.79086 4 4 5.79086 4 8C4 10.2091 5.79086 12 8 12H10V10H8C6.89543 10 6 9.10457 6 8C6 6.89543 6.89543 6 8 6H10V4H8Z' },
};
