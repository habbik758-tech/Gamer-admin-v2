import type { MatchMap } from '../types';
import bermudaBanner from '../assets/images/map_bermuda_night_1797388890669.jpg';
import purgatoryBanner from '../assets/images/map_purgatory_night_1797388890007.jpg';
import kalahariBanner from '../assets/images/map_kalahari_night_1797388891400.jpg';
import alpineBanner from '../assets/images/map_alpine_night_1797388891527.jpg';
import nexterraBanner from '../assets/images/map_nexterra_night_1797388890071.jpg';

export const MAP_BANNERS: Record<MatchMap, string> = {
  Bermuda: bermudaBanner,
  Purgatory: purgatoryBanner,
  Kalahari: kalahariBanner,
  Alpine: alpineBanner,
  Nexterra: nexterraBanner,
};
