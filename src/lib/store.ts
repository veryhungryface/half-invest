'use client';

import { create } from 'zustand';
import type { Range } from './types';

interface UIState {
  selectedSymbol: string;
  range: Range;
  setSelectedSymbol: (s: string) => void;
  setRange: (r: Range) => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedSymbol: 'AAPL',
  range: '1Y',
  setSelectedSymbol: (s) => set({ selectedSymbol: s }),
  setRange: (r) => set({ range: r }),
}));
