// ========== CRIPTOMONEDAS PRINCIPALES (CoinGecko) ==========
let allCoins = [];
let coinsShown = 0;
const COINS_PER_PAGE = 20;

async function cargarCriptos() {
    const grid = document.getElementById('crypto-grid');
    if (!grid) return;
    try {
        const res = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1');
        if (!res.ok) throw new Error('Error CoinGecko');
        allCoins = await res.json();
        coinsShown = 0;
        grid.innerHTML = '';
        mostrarMasCoins();
    } catch (e) {
        grid.innerHTML = '<p class="col-span-full text-center text-sm text-gray-500 py-4">No se pudieron cargar las cotizaciones de criptomonedas.</p>';
    }
}

function crearCoinCard(coin, index) {
    const cambio = coin.price_change_percentage_24h || 0;
    const positivo = cambio >= 0;
    const colorCambio = positivo ? 'text-emerald-600' : 'text-red-500';
    const bgCambio = positivo ? 'bg-emerald-50' : 'bg-red-50';
    const flecha = positivo ? '▲' : '▼';
    const precio = coin.current_price >= 1
        ? `$${coin.current_price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : `$${coin.current_price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;

    const div = document.createElement('div');
    div.className = 'crypto-card bg-white rounded-xl border border-gray-200 shadow-sm p-4';
    div.style.setProperty('--delay', `${index * 50}ms`);
    div.innerHTML = `
        <div class="flex items-center gap-2 mb-2">
            <img src="${coin.image}" alt="${coin.name}" class="w-6 h-6 rounded-full" loading="lazy">
            <span class="text-xs font-semibold text-gray-500 uppercase">${coin.symbol}</span>
            <span class="text-xs text-gray-400 ml-auto">#${coin.market_cap_rank || ''}</span>
        </div>
        <p class="text-lg font-bold text-gray-800 tabular-nums">${precio}</p>
        <p class="badge-change ${colorCambio} ${bgCambio} text-xs font-semibold px-2 py-0.5 rounded-full inline-block mt-1">
            ${flecha} ${Math.abs(cambio).toFixed(2)}%
        </p>`;
    return div;
}

function mostrarMasCoins() {
    const grid = document.getElementById('crypto-grid');
    const btn = document.getElementById('btn-ver-mas-crypto');
    const counter = document.getElementById('crypto-counter');
    if (!grid) return;

    const end = Math.min(coinsShown + COINS_PER_PAGE, allCoins.length);
    for (let i = coinsShown; i < end; i++) {
        grid.appendChild(crearCoinCard(allCoins[i], i - coinsShown));
    }
    coinsShown = end;

    if (counter) {
        counter.textContent = `Mostrando ${coinsShown} de ${allCoins.length} criptomonedas`;
    }

    if (btn) {
        btn.style.display = coinsShown >= allCoins.length ? 'none' : '';
    }
}

// ========== MENÚ MOBILE ==========
function initMenu() {
    const toggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('mobile-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => nav.classList.toggle('hidden'));
    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => nav.classList.add('hidden'));
    });
}

// ========== ACORDEÓN ==========
function toggleAccordion(btn) {
    const content = btn.nextElementSibling;
    const chevron = btn.querySelector('.accordion-chevron');
    content.classList.toggle('open');
    chevron.classList.toggle('rotate');
}

// ========== MODALES (legacy) ==========
function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
}

function closeModalOutside(e, id) {
    if (e.target === e.currentTarget) closeModal(id);
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        document.querySelectorAll('[id^="modal-"]').forEach(m => {
            if (!m.classList.contains('hidden')) closeModal(m.id);
        });
    }
});

// ========== CONVERSOR DE DIVISAS ==========
let tasas = { usdArs: null, pygUsd: null };

async function cargarTasas() {
    try {
        const resBlue = await fetch('https://criptoya.com/api/dolar');
        const dataBlue = await resBlue.json();
        tasas.usdArs = (dataBlue.blue.bid + dataBlue.blue.ask) / 2;
        const elUsd = document.getElementById('tasa-usd');
        if (elUsd) elUsd.textContent = `USD/ARS: $${tasas.usdArs.toFixed(0)}`;
    } catch (e) {
        const elUsd = document.getElementById('tasa-usd');
        if (elUsd) elUsd.textContent = 'USD/ARS: no disponible';
    }

    try {
        const resPyg = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
        const dataPyg = await resPyg.json();
        tasas.pygUsd = dataPyg.usd.pyg;

        if (tasas.usdArs && tasas.pygUsd) {
            const pygArs = tasas.pygUsd / tasas.usdArs;
            const elPyg = document.getElementById('tasa-pyg');
            if (elPyg) elPyg.textContent = `1 ARS ≈ ${pygArs.toFixed(1)} PYG`;
        }
    } catch (e) {
        const elPyg = document.getElementById('tasa-pyg');
        if (elPyg) elPyg.textContent = 'PYG/ARS: no disponible';
    }

    calcularConversion();
}

function calcularConversion() {
    const montoEl = document.getElementById('conv-monto');
    const monedaEl = document.getElementById('conv-moneda');
    if (!montoEl || !monedaEl) return;

    const monto = parseFloat(montoEl.value) || 0;
    const moneda = monedaEl.value;

    if (!tasas.usdArs || !tasas.pygUsd) return;

    const pygPorArs = tasas.pygUsd / tasas.usdArs;
    let val1, val2, label1, label2;

    if (moneda === 'ARS') {
        val1 = monto / tasas.usdArs;
        val2 = monto * pygPorArs;
        label1 = '🇺🇸 Dólares (USD)';
        label2 = '🇵🇾 Guaraníes (PYG)';
    } else if (moneda === 'USD') {
        val1 = monto * tasas.usdArs;
        val2 = monto * tasas.pygUsd;
        label1 = '🇦🇷 Pesos (ARS)';
        label2 = '🇵🇾 Guaraníes (PYG)';
    } else {
        val1 = monto / pygPorArs;
        val2 = monto / tasas.pygUsd;
        label1 = '🇦🇷 Pesos (ARS)';
        label2 = '🇺🇸 Dólares (USD)';
    }

    const fmt = (n, decimals) => n.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

    const el1L = document.getElementById('conv-label-1');
    const el1V = document.getElementById('conv-valor-1');
    const el2L = document.getElementById('conv-label-2');
    const el2V = document.getElementById('conv-valor-2');

    if (el1L) el1L.textContent = label1;
    if (el1V) el1V.textContent = label1.includes('PYG') ? `₲ ${fmt(val1, 0)}` : label1.includes('USD') ? `US$ ${fmt(val1, 2)}` : `$ ${fmt(val1, 2)}`;
    if (el2L) el2L.textContent = label2;
    if (el2V) el2V.textContent = label2.includes('PYG') ? `₲ ${fmt(val2, 0)}` : label2.includes('USD') ? `US$ ${fmt(val2, 2)}` : `$ ${fmt(val2, 2)}`;
}

// ========== TABLA DÓLAR CRIPTO (USDT) ==========
const EXCHANGES = ['lemoncash', 'belo', 'buenbit', 'fiwind', 'binancep2p', 'ripio'];
const NOMBRES = {
    lemoncash: 'Lemon',
    belo: 'Belo',
    buenbit: 'Buenbit',
    fiwind: 'Fiwind',
    binancep2p: 'Binance P2P',
    ripio: 'Ripio'
};

const formatARS = (n) =>
    n != null ? `$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-';

async function cargarCotizaciones() {
    const tbody = document.getElementById('tabla-body');
    if (!tbody) return;
    try {
        const res = await fetch('https://criptoya.com/api/usdt/ars/0.1');
        if (!res.ok) throw new Error('Error en la API');
        const data = await res.json();

        const filas = EXCHANGES
            .filter(key => data[key])
            .map(key => ({
                nombre: NOMBRES[key] || key.charAt(0).toUpperCase() + key.slice(1),
                compra: data[key].totalAsk,
                venta: data[key].totalBid
            }))
            .sort((a, b) => a.compra - b.compra);

        if (filas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="px-4 py-8 text-center text-gray-500">No se encontraron cotizaciones.</td></tr>';
            return;
        }

        const minCompra = filas[0].compra;
        const maxCompra = filas[filas.length - 1].compra;

        tbody.innerHTML = filas.map(f => {
            let bg = '';
            if (f.compra === minCompra) bg = 'bg-green-50';
            else if (f.compra === maxCompra) bg = 'bg-red-50';
            return `
                <tr class="${bg} border-b border-gray-100 last:border-0">
                    <td class="px-4 py-3 font-medium text-gray-800">${f.nombre}</td>
                    <td class="px-4 py-3 text-right tabular-nums text-gray-700">${formatARS(f.compra)}</td>
                    <td class="px-4 py-3 text-right tabular-nums text-gray-700">${formatARS(f.venta)}</td>
                </tr>`;
        }).join('');

        const ahora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const info = document.getElementById('ultima-actualizacion');
        if (info) {
            info.textContent = `Última actualización: ${ahora}`;
            info.classList.remove('hidden');
        }
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="3" class="px-4 py-8 text-center text-red-500">No pudimos obtener las cotizaciones. Intentá de nuevo en unos segundos.</td></tr>';
    }
}

// ========== SCROLL ANIMATIONS (IntersectionObserver) ==========
function initScrollAnimations() {
    const elements = document.querySelectorAll('.animate-on-scroll');
    if (!elements.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(el => observer.observe(el));
}

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
    initMenu();

    const montoEl = document.getElementById('conv-monto');
    const monedaEl = document.getElementById('conv-moneda');
    if (montoEl) montoEl.addEventListener('input', calcularConversion);
    if (monedaEl) monedaEl.addEventListener('change', calcularConversion);

    const btnVerMas = document.getElementById('btn-ver-mas-crypto');
    if (btnVerMas) btnVerMas.addEventListener('click', mostrarMasCoins);

    cargarCriptos();
    cargarTasas();
    cargarCotizaciones();

    initScrollAnimations();
});
