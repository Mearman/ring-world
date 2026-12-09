// The page entry (index.html). The walking skeleton starts the real page with the
// feature flags in ?flags= (src/skeleton/wire.ts); startApp does the boot.

import { stripBase } from './base-path.ts';
import { startSkeleton } from './skeleton/wire.ts';

// `?phone-report=1` on any ring link opens the phone report page at that place
// (task bench-phone-report): src/bench/phone/.
if (new URLSearchParams(location.search).has('phone-report')) {
  const address = `${stripBase(location.pathname)}${location.search}`;
  location.replace(
    `${import.meta.env.BASE_URL}bench/phone/?address=${encodeURIComponent(address)}`,
  );
} else {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const message = document.getElementById('boot-message') as HTMLElement;
  startSkeleton({ canvas, message });
}
