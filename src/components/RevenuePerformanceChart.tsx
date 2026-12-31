import { useMemo, useState } from 'react';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import { formatBRL } from '../data/seedData';
import type { OrderRecord } from '../types';

export type RevenueTimeframe = 'diario' | 'semanal' | 'mensal' | 'anual';

interface RevenueBucket {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  ordersCount: number;
}

interface RevenuePerformanceChartProps {
  orders: OrderRecord[];
}

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getOrderDate(order: OrderRecord): Date {
  if (order.createdAt && typeof order.createdAt.toDate === 'function') {
    return order.createdAt.toDate();
  }
  return new Date();
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function startOfWeekMonday(d: Date): Date {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
}

function buildBuckets(orders: OrderRecord[], timeframe: RevenueTimeframe): RevenueBucket[] {
  const now = new Date();
  const validOrders = orders.filter((o) => o.status !== 'cancelado');

  if (timeframe === 'diario') {
    const today = startOfDay(now);
    const buckets: RevenueBucket[] = [];
    const map = new Map<string, RevenueBucket>();

    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const bucket: RevenueBucket = {
        key,
        label: i === 0 ? 'Hoje' : `${WEEKDAY_SHORT[date.getDay()]} ${dd}`,
        fullLabel: `${WEEKDAY_SHORT[date.getDay()]}, ${dd}/${mm}/${date.getFullYear()}`,
        revenue: 0,
        ordersCount: 0,
      };
      buckets.push(bucket);
      map.set(key, bucket);
    }

    for (const order of validOrders) {
      const dt = startOfDay(getOrderDate(order));
      const key = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
      const target = map.get(key);
      if (target) {
        target.revenue += order.total;
        target.ordersCount += 1;
      }
    }
    return buckets;
  }

  if (timeframe === 'semanal') {
    const currentWeekStart = startOfWeekMonday(now);
    const buckets: RevenueBucket[] = [];
    const map = new Map<string, RevenueBucket>();

    for (let i = 7; i >= 0; i -= 1) {
      const weekStart = new Date(
        currentWeekStart.getFullYear(),
        currentWeekStart.getMonth(),
        currentWeekStart.getDate() - i * 7
      );
      const weekEnd = new Date(
        weekStart.getFullYear(),
        weekStart.getMonth(),
        weekStart.getDate() + 6
      );
      const key = `${weekStart.getFullYear()}-${weekStart.getMonth()}-${weekStart.getDate()}`;
      const sDd = String(weekStart.getDate()).padStart(2, '0');
      const sMm = String(weekStart.getMonth() + 1).padStart(2, '0');
      const eDd = String(weekEnd.getDate()).padStart(2, '0');
      const eMm = String(weekEnd.getMonth() + 1).padStart(2, '0');
      const bucket: RevenueBucket = {
        key,
        label: i === 0 ? 'Atual' : `${sDd}/${sMm}`,
        fullLabel: `Semana ${sDd}/${sMm} a ${eDd}/${eMm}`,
        revenue: 0,
        ordersCount: 0,
      };
      buckets.push(bucket);
      map.set(key, bucket);
    }

    for (const order of validOrders) {
      const ws = startOfWeekMonday(getOrderDate(order));
      const key = `${ws.getFullYear()}-${ws.getMonth()}-${ws.getDate()}`;
      const target = map.get(key);
      if (target) {
        target.revenue += order.total;
        target.ordersCount += 1;
      }
    }
    return buckets;
  }

  if (timeframe === 'mensal') {
    const buckets: RevenueBucket[] = [];
    const map = new Map<string, RevenueBucket>();

    for (let i = 11; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const shortYear = String(date.getFullYear()).slice(-2);
      const bucket: RevenueBucket = {
        key,
        label: MONTH_SHORT[date.getMonth()],
        fullLabel: `${MONTH_SHORT[date.getMonth()]}/${shortYear}`,
        revenue: 0,
        ordersCount: 0,
      };
      buckets.push(bucket);
      map.set(key, bucket);
    }

    for (const order of validOrders) {
      const dt = getOrderDate(order);
      const key = `${dt.getFullYear()}-${dt.getMonth()}`;
      const target = map.get(key);
      if (target) {
        target.revenue += order.total;
        target.ordersCount += 1;
      }
    }
    return buckets;
  }

  // Anual (últimos 5 anos)
  const buckets: RevenueBucket[] = [];
  const map = new Map<string, RevenueBucket>();
  const currentYear = now.getFullYear();

  for (let i = 4; i >= 0; i -= 1) {
    const year = currentYear - i;
    const key = String(year);
    const bucket: RevenueBucket = {
      key,
      label: key,
      fullLabel: `Ano ${year}`,
      revenue: 0,
      ordersCount: 0,
    };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  for (const order of validOrders) {
    const yearKey = String(getOrderDate(order).getFullYear());
    const target = map.get(yearKey);
    if (target) {
      target.revenue += order.total;
      target.ordersCount += 1;
    }
  }
  return buckets;
}

function formatCompactBRL(value: number): string {
  if (value === 0) return 'R$ 0';
  if (value >= 1000000) return `R$ ${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `R$ ${(value / 1000).toFixed(1)}k`;
  return `R$ ${Math.round(value)}`;
}

const TIMEFRAME_OPTIONS: { id: RevenueTimeframe; label: string; subtitle: string }[] = [
  { id: 'diario', label: 'Diário', subtitle: 'Últimos 7 dias' },
  { id: 'semanal', label: 'Semanal', subtitle: 'Últimas 8 semanas' },
  { id: 'mensal', label: 'Mensal', subtitle: 'Últimos 12 meses' },
  { id: 'anual', label: 'Anual', subtitle: 'Últimos 5 anos' },
];

export function RevenuePerformanceChart({ orders }: RevenuePerformanceChartProps) {
  const [timeframe, setTimeframe] = useState<RevenueTimeframe>('diario');
  const [chartType, setChartType] = useState<'area' | 'barras'>('area');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const buckets = useMemo(() => buildBuckets(orders, timeframe), [orders, timeframe]);

  const metrics = useMemo(() => {
    const periodRevenue = buckets.reduce((acc, b) => acc + b.revenue, 0);
    const periodOrders = buckets.reduce((acc, b) => acc + b.ordersCount, 0);
    const avgTicket = periodOrders > 0 ? periodRevenue / periodOrders : 0;

    let peak = buckets[0] || { label: '—', fullLabel: '—', revenue: 0, ordersCount: 0 };
    for (const b of buckets) {
      if (b.revenue > peak.revenue) peak = b;
    }

    const currentBucket = buckets[buckets.length - 1];
    const previousBucket = buckets[buckets.length - 2];
    let deltaPercent: number | null = null;
    if (currentBucket && previousBucket) {
      if (previousBucket.revenue > 0) {
        deltaPercent =
          ((currentBucket.revenue - previousBucket.revenue) / previousBucket.revenue) * 100;
      } else if (currentBucket.revenue > 0) {
        deltaPercent = 100;
      } else {
        deltaPercent = 0;
      }
    }

    return {
      periodRevenue,
      periodOrders,
      avgTicket,
      peak,
      deltaPercent,
    };
  }, [buckets]);

  const activeIndex =
    hoveredIndex !== null && hoveredIndex < buckets.length
      ? hoveredIndex
      : buckets.length - 1;
  const activeBucket = buckets[activeIndex];

  const maxRevenue = Math.max(...buckets.map((b) => b.revenue), 100);
  const niceMax = Math.ceil(maxRevenue / 50) * 50;

  // SVG coordinate system
  const svgWidth = 760;
  const svgHeight = 250;
  const padLeft = 64;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 36;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const points = buckets.map((bucket, idx) => {
    const x =
      buckets.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (buckets.length - 1)) * plotWidth;
    const ratio = niceMax > 0 ? bucket.revenue / niceMax : 0;
    const y = padTop + plotHeight - ratio * plotHeight;
    return { x, y, bucket, idx };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
    value: niceMax * fraction,
    y: padTop + plotHeight - fraction * plotHeight,
  }));

  const currentMeta = TIMEFRAME_OPTIONS.find((t) => t.id === timeframe)!;
  const hasAnyData = metrics.periodRevenue > 0;

  return (
    <section
      aria-label="Performance de Faturamento"
      className="bg-[#16161B] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Cabeçalho e controles de tempo gráfico */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#C9A461]">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Performance de Faturamento</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="text-[#A8A29E]">{currentMeta.subtitle}</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8] mt-1">
            Evolução Financeira do Salão
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/10"
            role="tablist"
            aria-label="Selecionar tempo gráfico do faturamento"
          >
            {TIMEFRAME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={timeframe === opt.id}
                onClick={() => {
                  setTimeframe(opt.id);
                  setHoveredIndex(null);
                }}
                className={`menue-interactive-btn px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === opt.id
                    ? 'bg-[#C9A461] text-[#0D0D0F] font-semibold'
                    : 'text-[#A8A29E] hover:text-[#F5F1E8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/10"
            role="group"
            aria-label="Tipo de visualização"
          >
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`menue-interactive-btn px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                chartType === 'area'
                  ? 'bg-white/12 text-[#F5F1E8]'
                  : 'text-[#A8A29E] hover:text-[#F5F1E8]'
              }`}
            >
              Linha
            </button>
            <button
              type="button"
              onClick={() => setChartType('barras')}
              className={`menue-interactive-btn px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                chartType === 'barras'
                  ? 'bg-white/12 text-[#F5F1E8]'
                  : 'text-[#A8A29E] hover:text-[#F5F1E8]'
              }`}
            >
              Colunas
            </button>
          </div>
        </div>
      </div>

      {/* Faixa de métricas do período (sem cards aninhados — divisores sutis) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-y border-white/10">
        <div>
          <p className="text-xs text-[#A8A29E]">Faturamento ({currentMeta.label})</p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#C9A461] tabular-nums">
            {formatBRL(metrics.periodRevenue)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#A8A29E]">Variação Recente</p>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums">
            {metrics.deltaPercent !== null && metrics.deltaPercent > 0 ? (
              <>
                <TrendingUp className="w-4 h-4 text-[#4ADE80]" />
                <span className="text-[#4ADE80]">+{metrics.deltaPercent.toFixed(1)}%</span>
              </>
            ) : metrics.deltaPercent !== null && metrics.deltaPercent < 0 ? (
              <>
                <TrendingDown className="w-4 h-4 text-[#FCA5A5]" />
                <span className="text-[#FCA5A5]">{metrics.deltaPercent.toFixed(1)}%</span>
              </>
            ) : (
              <span className="text-[#D6D0C4]">0,0%</span>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs text-[#A8A29E]">Pico no Período</p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#F5F1E8] tabular-nums">
            {formatBRL(metrics.peak.revenue)}
          </p>
          <p className="text-[11px] text-[#A8A29E] truncate">{metrics.peak.fullLabel}</p>
        </div>

        <div>
          <p className="text-xs text-[#A8A29E]">Volume & Ticket Médio</p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#F5F1E8] tabular-nums">
            {metrics.periodOrders} {metrics.periodOrders === 1 ? 'pedido' : 'pedidos'}
          </p>
          <p className="text-[11px] text-[#A8A29E] font-mono tabular-nums">
            Média {formatBRL(metrics.avgTicket)}
          </p>
        </div>
      </div>

      {/* Barra de inspeção do ponto selecionado */}
      {activeBucket && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-[#0D0D0F] border border-white/10 rounded-lg px-4 py-2.5">
          <div className="flex items-center gap-2 text-[#D6D0C4]">
            <span className="text-[#C9A461] font-medium">{activeBucket.fullLabel}</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="font-mono text-[#F5F1E8] font-semibold tabular-nums">
              {formatBRL(activeBucket.revenue)}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[#A8A29E] font-mono tabular-nums">
            <span>
              {activeBucket.ordersCount} {activeBucket.ordersCount === 1 ? 'pedido' : 'pedidos'}
            </span>
            <span aria-hidden="true" className="text-white/20">
              /
            </span>
            <span>
              Ticket:{' '}
              {formatBRL(
                activeBucket.ordersCount > 0
                  ? activeBucket.revenue / activeBucket.ordersCount
                  : 0
              )}
            </span>
          </div>
        </div>
      )}

      {/* Área do Gráfico SVG Responsivo */}
      <div className="w-full overflow-x-auto">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Gráfico de performance de faturamento ${currentMeta.label}`}
          >
            <defs>
              <linearGradient id="menueRevenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C9A461" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#C9A461" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="menueBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#DFC086" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#C9A461" stopOpacity="0.45" />
              </linearGradient>
            </defs>

            {/* Linhas horizontais e eixo Y */}
            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={tick.y}
                  x2={svgWidth - padRight}
                  y2={tick.y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray={idx === 0 ? undefined : '3 4'}
                />
                <text
                  x={padLeft - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#8C867E"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatCompactBRL(tick.value)}
                </text>
              </g>
            ))}

            {/* Visualização em Linha / Área */}
            {chartType === 'area' && (
              <>
                <path d={areaPath} fill="url(#menueRevenueAreaGrad)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#C9A461"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* Visualização em Colunas */}
            {chartType === 'barras' &&
              points.map((pt) => {
                const slotWidth = plotWidth / Math.max(buckets.length, 1);
                const barWidth = Math.min(44, Math.max(16, slotWidth * 0.56));
                const barHeight = Math.max(2, padTop + plotHeight - pt.y);
                const isActive = pt.idx === activeIndex;
                return (
                  <rect
                    key={pt.bucket.key}
                    x={pt.x - barWidth / 2}
                    y={pt.bucket.revenue > 0 ? pt.y : padTop + plotHeight - 2}
                    width={barWidth}
                    height={pt.bucket.revenue > 0 ? barHeight : 2}
                    rx="5"
                    fill={isActive ? '#DFC086' : 'url(#menueBarGrad)'}
                    opacity={isActive ? 1 : 0.78}
                    className="transition-opacity duration-150"
                  />
                );
              })}

            {/* Guia vertical, pontos interativos e eixo X */}
            {points.map((pt) => {
              const isActive = pt.idx === activeIndex;
              const slotWidth = plotWidth / Math.max(buckets.length, 1);

              return (
                <g
                  key={pt.bucket.key}
                  onMouseEnter={() => setHoveredIndex(pt.idx)}
                  onClick={() => setHoveredIndex(pt.idx)}
                  className="cursor-pointer"
                >
                  {/* Zona de clique/hover invisível generosa */}
                  <rect
                    x={pt.x - slotWidth / 2}
                    y={padTop}
                    width={slotWidth}
                    height={plotHeight + padBottom}
                    fill="transparent"
                  />

                  {isActive && (
                    <line
                      x1={pt.x}
                      y1={padTop}
                      x2={pt.x}
                      y2={padTop + plotHeight}
                      stroke="rgba(201,164,97,0.45)"
                      strokeDasharray="3 3"
                    />
                  )}

                  {chartType === 'area' && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 3.5}
                      fill={isActive ? '#F5F1E8' : '#C9A461'}
                      stroke="#0D0D0F"
                      strokeWidth="2"
                    />
                  )}

                  <text
                    x={pt.x}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    fill={isActive ? '#F5F1E8' : '#8C867E'}
                    fontSize="10.5"
                    fontWeight={isActive ? '600' : '400'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {pt.bucket.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {!hasAnyData && (
        <p className="text-xs text-[#A8A29E] text-center">
          Nenhum pedido concluído neste período ainda — o gráfico será atualizado automaticamente em tempo real assim que os pedidos forem realizados.
        </p>
      )}
    </section>
  );
}
