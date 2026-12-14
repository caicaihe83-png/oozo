import { resolvePublicAsset } from '../utils/assetUrl';

export type SoapId = 'lavender-swirl' | 'citrus-peel' | 'charcoal-mist';

export type SoapVariantId = 'wrapped' | 'naked';

export type CeramicDishId = 'ripple' | 'pebble' | 'dune';

export interface SoapVariant {
  id: SoapVariantId;
  label: string;
  priceDelta: number;
  detail: string;
}

export interface CeramicDishProduct {
  id: CeramicDishId;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  image: string;
}

export interface SoapProduct {
  id: SoapId;
  name: string;
  subtitle: string;
  scentFamily: string;
  price: number;
  weightGrams: number;
  batchCode: string;
  originNote: string;
  shortDescription: string;
  editorialNote: string;
  keyIngredients: string[];
  botanicalTop: string;
  aromaNotes: {
    top: string;
    heart: string;
    base: string;
  };
  palette: {
    baseHex: string;
    swirlPrimaryHex: string;
    swirlSecondaryHex: string;
    accentHex: string;
    botanicalHex: string;
    botanicalSecondaryHex: string;
    paperHex: string;
    inkHex: string;
    sectionBgHex: string;
    sectionAccentHex: string;
    sectionTextHex: string;
  };
  frontImage: string;
  unwrappedImage: string;
  detailImage: string;
  studioImage: string;
  /** Optional external GLB URL for direct high-poly photogrammetry / sculpted mesh swap */
  gltfUrl?: string;
  hotspotNotes: {
    body: { title: string; detail: string };
    band: { title: string; detail: string };
    botanical: { title: string; detail: string };
  };
}

export const SOAP_VARIANTS: SoapVariant[] = [
  {
    id: 'wrapped',
    label: 'Paper-Band Bar',
    priceDelta: 0,
    detail: 'Wrapped in signature warm cotton belly-band',
  },
  {
    id: 'naked',
    label: 'Unwrapped Refill',
    priceDelta: -1,
    detail: 'Zero-packaging bar for existing trays',
  },
];

export const CERAMIC_DISHES: CeramicDishProduct[] = [
  {
    id: 'ripple',
    name: 'Ripple',
    subtitle: 'Round textured dish',
    description:
      'A softly textured round stoneware dish with delicate radial detailing and natural speckles.',
    price: 12,
    image: resolvePublicAsset('assets/aistudio/download_9f04daaa.png'),
  },
  {
    id: 'pebble',
    name: 'Pebble',
    subtitle: 'Organic ivory dish',
    description:
      'An organic ivory dish with an asymmetric silhouette and subtle natural stone texture.',
    price: 12,
    image: resolvePublicAsset('assets/aistudio/ivory-tray_f47b0cd4.png'),
  },
  {
    id: 'dune',
    name: 'Dune',
    subtitle: 'Rounded rectangular dish',
    description:
      'A softly rectangular stoneware dish with rounded corners and warm, earthy marbling.',
    price: 12,
    image: resolvePublicAsset('assets/aistudio/23_6ec8a27b.png'),
  },
];

export const SOAP_PRODUCTS: SoapProduct[] = [
  {
    id: 'lavender-swirl',
    name: 'Lavender Swirl',
    subtitle: 'Calming Botanicals',
    scentFamily: 'Herbaceous Floral',
    price: 14,
    weightGrams: 125,
    batchCode: 'Batch 042',
    originNote: 'Hand-poured in Stroud, Gloucestershire',
    shortDescription:
      'Whipped lilac clay and creamy oat milk swirled into a velvety bar, crowned with English lavender buds.',
    editorialNote:
      'Cold-cured for six weeks on slatted ash racks to preserve gentle glycerin moisture and a dense, calming evening lather.',
    keyIngredients: [
      'English Lavender Essential Oil',
      'Raw Unrefined Shea Butter',
      'French Purple Kaolin Clay',
      'Cold-Pressed Olive Oil',
      'Dried Cotswold Lavender Buds',
    ],
    botanicalTop: 'Whole dried Cotswold lavender buds',
    aromaNotes: {
      top: 'Crushed Lavender Stem',
      heart: 'Wild Clary Sage',
      base: 'Warm Oat & Cedar',
    },
    palette: {
      baseHex: '#EFE6DA',
      swirlPrimaryHex: '#9A78AF',
      swirlSecondaryHex: '#C1A7D2',
      accentHex: '#DCD5E5',
      botanicalHex: '#635677',
      botanicalSecondaryHex: '#8E805E',
      paperHex: '#F1ECE2',
      inkHex: '#292925',
      sectionBgHex: '#E9E4EE',
      sectionAccentHex: '#DCD5E5',
      sectionTextHex: '#292925',
    },
    frontImage: resolvePublicAsset('assets/aistudio/Lavender-Swirl-Front_b7e06c26.png'),
    unwrappedImage: resolvePublicAsset('assets/aistudio/Lavender-Swirl_9875ffdb.png'),
    detailImage: resolvePublicAsset('assets/aistudio/Lavender-Swirl-Detail_20d13821.png'),
    studioImage: resolvePublicAsset('assets/aistudio/Lavender-Swirl_9875ffdb.png'),
    hotspotNotes: {
      body: {
        title: 'Lilac Kaolin & Shea Swirl',
        detail:
          'Hand-swirled at light trace with French purple kaolin clay and raw shea butter for a creamy, non-stripping cleanse.',
      },
      band: {
        title: 'Original OOZO Cotton Belly-Band',
        detail:
          'Uncoated warm cream cotton rag sleeve with serif OOZO header and handwritten Lavender Swirl script.',
      },
      botanical: {
        title: 'Cotswold Lavender Buds',
        detail:
          'Harvested at peak bloom in Snowshill and scattered across the marbled lilac crest while still warm.',
      },
    },
  },
  {
    id: 'citrus-peel',
    name: 'Citrus Peel',
    subtitle: 'Sunlit Awakening',
    scentFamily: 'Bright Zesty Citrus',
    price: 14,
    weightGrams: 125,
    batchCode: 'Batch 044',
    originNote: 'Hand-poured in Stroud, Gloucestershire',
    shortDescription:
      'Burnt tangerine marbling meets pistachio-sage honeycomb dimples and bright sun-dried calendula petals.',
    editorialNote:
      'Built for crisp British mornings, pairing cold-pressed sweet orange peel exfoliation with silky olive & pistachio botanical oils.',
    keyIngredients: [
      'Sicilian Bergamot & Blood Orange',
      'Sun-Dried Calendula Petals',
      'Pistachio Clay & Matcha Leaf',
      'Extra Virgin Olive Oil',
      'Annatto Seed Infusion',
    ],
    botanicalTop: 'Calendula petals & pistachio-green honeycomb stamps',
    aromaNotes: {
      top: 'Pressed Blood Orange Zest',
      heart: 'Calabrian Bergamot',
      base: 'Calendula & Green Leaf',
    },
    palette: {
      baseHex: '#C7582A',
      swirlPrimaryHex: '#E07943',
      swirlSecondaryHex: '#B6C38A',
      accentHex: '#EACDB4',
      botanicalHex: '#DC8E1E',
      botanicalSecondaryHex: '#B6C38A',
      paperHex: '#F1ECE2',
      inkHex: '#292925',
      sectionBgHex: '#F1E8DE',
      sectionAccentHex: '#EACDB4',
      sectionTextHex: '#292925',
    },
    frontImage: resolvePublicAsset('assets/aistudio/Citrus-Peel-Front_45720c37.png'),
    unwrappedImage: resolvePublicAsset('assets/aistudio/Citrus-Peel_b764acc7.png'),
    detailImage: resolvePublicAsset('assets/aistudio/image_9eef64a6.png'),
    studioImage: resolvePublicAsset('assets/aistudio/Citrus-Peel_b764acc7.png'),
    hotspotNotes: {
      body: {
        title: 'Tangerine & Pistachio Dual Pour',
        detail:
          'Warm annatto terracotta soap paired on the top face with calming pistachio-green clay stamped with tactile circular dimples.',
      },
      band: {
        title: 'Original OOZO Cotton Belly-Band',
        detail:
          'Uncoated warm cream paper wrap framing the craggy terracotta-orange top peak and speckled base.',
      },
      botanical: {
        title: 'Golden Calendula & Dimples',
        detail:
          'Vibrant dried calendula petals nestle beside hand-pressed circular honeycomb indentations on the pistachio half.',
      },
    },
  },
  {
    id: 'charcoal-mist',
    name: 'Charcoal Mist',
    subtitle: 'Mineral Detox',
    scentFamily: 'Crisp Mineral Wood',
    price: 15,
    weightGrams: 125,
    batchCode: 'Batch 047',
    originNote: 'Hand-poured in Stroud, Gloucestershire',
    shortDescription:
      'Deep binchotan charcoal and misty silver-white swirls topped with crushed mineral seeds and sea salt.',
    editorialNote:
      'Draws out city impurities without tightness, leaving skin balanced with cooling eucalyptus steam and Atlantic mineral salt.',
    keyIngredients: [
      'Activated Binchotan Charcoal',
      'Crushed Botanical Seeds & Sea Salt',
      'Eucalyptus & Black Spruce',
      'Organic Coconut & Babassu Oil',
      'White Kaolin Mist Swirl',
    ],
    botanicalTop: 'Crushed mineral seeds & dark charcoal grains',
    aromaNotes: {
      top: 'Cool Eucalyptus Leaf',
      heart: 'Atlantic Sea Mist',
      base: 'Smoked Cedar & Vetiver',
    },
    palette: {
      baseHex: '#2B2E2F',
      swirlPrimaryHex: '#4E5355',
      swirlSecondaryHex: '#C7CBC9',
      accentHex: '#CDD0CC',
      botanicalHex: '#4B3E31',
      botanicalSecondaryHex: '#8E7D67',
      paperHex: '#F1ECE2',
      inkHex: '#292925',
      sectionBgHex: '#E5E7E3',
      sectionAccentHex: '#CDD0CC',
      sectionTextHex: '#292925',
    },
    frontImage: resolvePublicAsset('assets/aistudio/Charcoal-Mist-Front_75152907.png'),
    unwrappedImage: resolvePublicAsset('assets/aistudio/Charcoal-Mist_f1a90f4e.png'),
    detailImage: resolvePublicAsset('assets/aistudio/Charcoal-Mist-Detail_a8a2718e.png'),
    studioImage: resolvePublicAsset('assets/aistudio/Charcoal-Mist_f1a90f4e.png'),
    hotspotNotes: {
      body: {
        title: 'Binchotan & Mist Swirl',
        detail:
          'Deep speckled charcoal base marbled across the top face with swirling white kaolin mist.',
      },
      band: {
        title: 'Original OOZO Cotton Belly-Band',
        detail:
          'Crisp warm cream cotton paper sleeve contrasting cleanly against the dark jagged charcoal peak.',
      },
      botanical: {
        title: 'Mineral Botanical Grains',
        detail:
          'Coarse toasted botanical seeds and mineral flecks provide gentle exfoliation across the misted charcoal face.',
      },
    },
  },
];
