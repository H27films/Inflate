export type CarId = 'slk250' | 'fortuner';

export type TyreCorner = 'FL' | 'FR' | 'RL' | 'RR';

export const TYRE_CORNERS: TyreCorner[] = ['FL', 'FR', 'RL', 'RR'];

export const CORNER_LABELS: Record<TyreCorner, string> = {
  FL: 'Front Left',
  FR: 'Front Right',
  RL: 'Rear Left',
  RR: 'Rear Right',
};

export interface CornerPressures {
  FL: number;
  FR: number;
  RL: number;
  RR: number;
}

export interface PressureLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  pressures: CornerPressures;
  beforePressures?: Partial<CornerPressures>;
  source: 'camera' | 'manual';
  station?: string;
  note?: string;
  lowTyre?: {
    corner: TyreCorner;
    beforeKpa?: number;
  };
  photoDataUrl?: string;
  detectedPsi?: number | null;
}

export interface PurchaseLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  vendor: string;
  brandModel: string;
  tyreSize: string;
  corners: TyreCorner[];
  totalCost: number;
  notes?: string;
}

export interface CarWashLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  price: number;
  location: string;
}

export interface FuelLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  cost: number; // Total RM paid
  pricePerLitre: number; // RM per litre
  rangeKm?: number; // Distance covered from this fill-up (entered at next refuel)
  station?: string;
}

export type RepairArea =
  | 'service-center'
  | 'engine-bay'
  | 'front-bumper'
  | 'front-left'
  | 'front-right'
  | 'rear-left'
  | 'rear-right'
  | 'rear-trunk';

export const REPAIR_AREA_LABELS: Record<RepairArea, string> = {
  'service-center': 'Servicing',
  'engine-bay': 'Engine Bay',
  'front-bumper': 'Front Bumper',
  'front-left': 'Front Left',
  'front-right': 'Front Right',
  'rear-left': 'Rear Left',
  'rear-right': 'Rear Right',
  'rear-trunk': 'Rear / Exhaust',
};

export interface RepairLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  area: RepairArea;
  pinX?: number;
  pinY?: number;
  headline: string;
  cost: number;
  garage: string;
  notes?: string;
}

export interface CarRenewals {
  insurance: string; // YYYY-MM-DD
  cartax: string; // YYYY-MM-DD
  coolant?: string; // YYYY-MM-DD (SLK only)
  carWash?: string; // YYYY-MM-DD
}

export type WheelImageKey =
  | 'sport-5spoke'
  | 'mesh-split'
  | 'turbine-dark'
  | 'all-terrain';

export type TyrePositionAxle = 'Front' | 'Back';

export type TyreAxle = TyrePositionAxle | 'Front & Back';

export interface SavedTyreOption {
  id: string;
  brandModel: string;
  price: number;
  axle: TyreAxle;
  tyreSize: string;
  wheelImageKey: WheelImageKey;
  imageFileName?: string;
  imageUrl?: string;
  notes?: string;
}

export interface CarProfile {
  id: CarId;
  displayTitle: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  bodyStyle: 'roadster' | 'suv';
  paintHex: string;
  accentLabel: string;
  recommendedKpa: CornerPressures;
  previousReadings?: Partial<CornerPressures>;
  defaultSizes: {
    front: string;
    rear: string;
  };
  renewals?: CarRenewals;
  odometerKm?: number;
  tankCapacityLitres?: number;
  acquiredDate?: string;
  pressureLogs: PressureLogEntry[];
  purchaseLogs: PurchaseLogEntry[];
  carWashLogs?: CarWashLogEntry[];
  repairLogs?: RepairLogEntry[];
  fuelLogs?: FuelLogEntry[];
  savedTyres?: SavedTyreOption[];
}

export interface PhotoAnalysisResult {
  isTyrePressureContext: boolean;
  detectedPsi: number | null;
  unitDetected: string;
  cornerHint: TyreCorner | 'ALL';
  confidence: 'high' | 'medium' | 'low';
  summary: string;
}

export interface TyreContact {
  id: string;
  company: string;
  website?: string;
  phone?: string;
  notes?: string;
}
