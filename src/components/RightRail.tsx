'use client';

import { AlertsFeed } from './AlertsFeed';
import { SymbolMeta } from './SymbolMeta';

export function RightRail() {
  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto">
        <AlertsFeed />
      </div>
      <div className="border-t hairline border-t-line">
        <SymbolMeta />
      </div>
    </div>
  );
}
