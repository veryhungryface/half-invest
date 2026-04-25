'use client';

import { useEffect, useRef } from 'react';
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  LineStyle,
  CrosshairMode,
} from 'lightweight-charts';
import type { HistoryResp } from '@/lib/api';

interface Props {
  data: HistoryResp | undefined;
  currency: string;
}

export function PriceChart({ data, currency }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const linesRef = useRef<IPriceLine[]>([]);

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      width: ref.current.clientWidth,
      height: ref.current.clientHeight,
      layout: {
        background: { color: '#0b0e11' },
        textColor: '#8b949e',
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: 11,
      },
      grid: {
        horzLines: { color: '#11151b' },
        vertLines: { color: '#11151b' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#2a3340', width: 1, style: LineStyle.Solid, labelBackgroundColor: '#161b22' },
        horzLine: { color: '#2a3340', width: 1, style: LineStyle.Solid, labelBackgroundColor: '#161b22' },
      },
      rightPriceScale: {
        borderColor: '#1f2630',
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderColor: '#1f2630',
        rightOffset: 4,
        timeVisible: false,
        secondsVisible: false,
      },
    });
    const series = chart.addAreaSeries({
      lineColor: '#3b82f6',
      topColor: 'rgba(59, 130, 246, 0.18)',
      bottomColor: 'rgba(59, 130, 246, 0.0)',
      lineWidth: 2,
      priceLineVisible: true,
      priceLineColor: '#3b82f6',
      priceLineStyle: LineStyle.Dotted,
      priceLineWidth: 1,
      lastValueVisible: true,
      priceFormat: {
        type: 'price',
        precision: currency === 'KRW' ? 0 : 2,
        minMove: currency === 'KRW' ? 1 : 0.01,
      },
    });
    chartRef.current = chart;
    seriesRef.current = series;

    const resize = () => {
      if (!ref.current || !chartRef.current) return;
      chartRef.current.applyOptions({
        width: ref.current.clientWidth,
        height: ref.current.clientHeight,
      });
    };
    const ro = new ResizeObserver(resize);
    ro.observe(ref.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      linesRef.current = [];
    };
  }, [currency]);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series || !data) return;
    const points = data.candles.map((c) => ({ time: c.time as never, value: c.close }));
    series.setData(points);

    // Clear old price lines
    for (const l of linesRef.current) series.removePriceLine(l);
    linesRef.current = [];

    if (data.ath > 0) {
      const ath = series.createPriceLine({
        price: data.ath,
        color: '#8b949e',
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: 'ATH',
      });
      const sixty = series.createPriceLine({
        price: data.ath * 0.6,
        color: '#f59e0b',
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: '-40%',
      });
      const half = series.createPriceLine({
        price: data.ath * 0.5,
        color: '#dc2626',
        lineWidth: 1,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: '-50%',
      });
      linesRef.current = [ath, sixty, half];
    }

    chartRef.current?.timeScale().fitContent();
  }, [data]);

  return <div ref={ref} className="w-full h-full" />;
}
