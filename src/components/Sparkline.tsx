'use client';

import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createChart, type IChartApi, type ISeriesApi, LineStyle } from 'lightweight-charts';
import { getHistory } from '@/lib/api';

export function Sparkline({ symbol }: { symbol: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  const { data } = useQuery({
    queryKey: ['history', symbol, '1M'],
    queryFn: () => getHistory(symbol, '1M'),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      width: 60,
      height: 18,
      layout: { background: { color: 'transparent' }, textColor: '#8b949e' },
      grid: { horzLines: { visible: false }, vertLines: { visible: false } },
      timeScale: { visible: false, borderVisible: false },
      rightPriceScale: { visible: false, borderVisible: false },
      handleScroll: false,
      handleScale: false,
      crosshair: { vertLine: { visible: false }, horzLine: { visible: false } },
    });
    const series = chart.addLineSeries({
      color: '#8b949e',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      lineStyle: LineStyle.Solid,
    });
    chartRef.current = chart;
    seriesRef.current = series;
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !data) return;
    const candles = data.candles;
    if (candles.length === 0) return;
    const points = candles.map((c) => ({ time: c.time as never, value: c.close }));
    seriesRef.current.setData(points);
    const first = candles[0].close;
    const last = candles[candles.length - 1].close;
    seriesRef.current.applyOptions({
      color: last >= first ? '#22c55e' : '#ef4444',
    });
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  return <div ref={ref} style={{ width: 60, height: 18 }} />;
}
