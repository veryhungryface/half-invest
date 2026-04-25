import { TopBar } from '@/components/TopBar';
import { Watchlist } from '@/components/Watchlist';
import { MainPanel } from '@/components/MainPanel';
import { RightRail } from '@/components/RightRail';

export default function Page() {
  return (
    <div className="h-screen w-screen grid grid-rows-[2.75rem_1fr] grid-cols-[20rem_1fr_19rem] bg-bg-base">
      <div className="col-span-3 row-start-1 border-b hairline border-b-line">
        <TopBar />
      </div>
      <aside className="row-start-2 col-start-1 border-r hairline border-r-line overflow-hidden">
        <Watchlist />
      </aside>
      <main className="row-start-2 col-start-2 overflow-hidden">
        <MainPanel />
      </main>
      <aside className="row-start-2 col-start-3 border-l hairline border-l-line overflow-hidden">
        <RightRail />
      </aside>
    </div>
  );
}
