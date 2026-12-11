export interface SubUsageArea {
  id: string;
  name: string;
  alanM2: number;
  assignedHeirId?: string; // Hangi mirasçıya tahsis edildiği
  assignedHeirName?: string;
  notes?: string;
  color?: string;
  coordinates: [number, number][]; // [lat, lng][]
  center?: [number, number];
}

export interface Parcel {
  id: string;
  ada: string;
  parselNo: string;
  mevkii?: string;
  ilce?: string;
  il?: string;
  mahalle?: string;
  pafta?: string;
  alanM2: number;
  nitelik: string; // Tarla, Zeytinlik, Bağ, Arsa vb.
  birimFiyatTL: number; // m² birim değeri
  toplamDegerTL: number;
  kmlFileName?: string;
  coordinates: [number, number][]; // [lat, lng][] outer boundary
  center?: [number, number];
  subUsageAreas?: SubUsageArea[]; // Parsel içi alt fiili kullanım alanları (Alt KML)
  notlar?: string;
}

export interface ParcelMetadata {
  ilAd: string;
  ilceAd: string;
  mahalleAd: string;
  mahalleId?: number;
  adaNo: string;
  parselNo: string;
  alan: string;
  nitelik: string;
  mevkii: string;
  pafta: string;
  zeminKmdurum?: string;
  ozet?: string;
}

export interface ParcelAdminItem {
  id: number;
  text: string;
}

export interface ParcelQueryResult extends ParcelMetadata {
  coordinates: { lat: number; lng: number }[];
}

export interface HeirBranch {
  id: string;
  adSoyad: string; // Veraset kolu adı (örn: "1. Veraset Kolu", "Ahmet Kolu")
  kokHisseOrani: string; // Fraction string örn: "1/3"
  aciklama?: string;
}

export interface Heir {
  id: string;
  adSoyad: string;
  tcKimlik?: string;
  telefon?: string;
  adres?: string;
  iban?: string;
  temsilTuru?: 'asaleten' | 'vekaleten' | 'velayeten' | 'vesayeten';
  temsilciBilgisi?: string;
  kusak: number; // 2, 3, 4 ...
  kokMurisKolId: string; // Hangi veraset koluna bağlı olduğu
  kolIciPayOrani?: string; // Bu kişinin kendi veraset kolundaki payı (örn: "1/2")
  hisseOrani: string; // Genel portföydeki net nihai hisse oranı (örn: "1/6")
  hakEdilenTL?: number; // Portföy toplamından aldığı pay
  hakEdilenM2?: number; // Eşdeğer m² hak edişi
  vekilMi?: boolean;
  sadeceNakitIstiyor?: boolean; // Tapu istemiyor, hakkını tamamen nakit ivaz olarak almak istiyor
  notlar?: string;
}

export interface PartitionContractConfig {
  murisAdSoyad: string;
  murisTcKimlik?: string;
  murisAnneBabaAdi?: string;
  murisDogumTarihi?: string;
  vefatTarihi?: string;
  sonYerlesimYeri?: string;
  verasetMakami?: string;
  verasetBelgeNo?: string;
  verasetTarihi?: string;
  duzenlemeTarihi?: string;
  duzenlemeYeri?: string;
  noterlikMakami?: string;
  taksimKapsami?: 'tam_tereke' | 'kismi_taksim';
  ivazOdemeVadesi?: string;
  teslimEsasi?: 'tescil_aninda' | 'imza_aninda' | 'ozel_tarih';
  teslimTarihi?: string;
  masrafPaylasimSekli: 'hisse_orani' | 'esit' | 'alan_odeyecek';
  sozlesmeSekli: 'noter_onayli' | 'adi_yazili';
  tumMirascilarOnayi: boolean;
  ozelNot?: string;
  vekilAdSoyad?: string;
  vekilTcKimlik?: string;
  vekaletTarihi?: string;
  vekaletNoterlik?: string;
  fiiliTaksimTarihi?: string;
}

export interface EqualizationItem {
  debtorId: string; // Borçlu malik (hak ettiğinden fazla parsel alan)
  debtorName: string;
  creditorId: string; // Alacaklı malik (hak ettiğinden az parsel alan)
  creditorName: string;
  amountTL: number;
  description: string;
}

export interface HeirBalance {
  heirId: string;
  heirName: string;
  kokMurisKolId: string;
  hisseOrani: string;
  sadeceNakitIstiyor?: boolean;
  hakEdilenTL: number;
  aldigiParsellerDegeriTL: number;
  aldigiParselAdlari: string[];
  netFarkTL: number; // Pozitif: Alacaklı, Negatif: Borçlu, 0: Tam denk
  durum: 'alacakli' | 'borclu' | 'denk';
}

export interface TaksimScenario {
  id: string;
  mode: 'pure_independent' | 'sibling_consolidation';
  name: string;
  description: string;
  assignments: Record<string, string[]>; // heirId -> parcelIds[]
  jointParcels?: Record<string, string[]>; // parcelId -> heirIds[] (kol ortaklığı durumunda)
  branchAssignments?: Record<string, string>; // parcelId -> branchId (üst kola ait olan parseller)
  balances: HeirBalance[];
  equalizationItems: EqualizationItem[];
  totalIvazAmountTL: number;
  maxDiscrepancyTL: number;
  aiJustification?: string;
  createdAt: string;
}

export interface ProjectState {
  id?: string;
  projectName: string;
  aciklama?: string;
  rootOwnerName?: string; // 1. Kuşak ilk mülk sahibi adı (örn. "İlk Mülk Sahibi" veya "Mehmet Bey")
  rootOwnerTitle?: string; // 1. Kuşak unvanı / başlığı (örn. "1. Kuşak · Kök Malik")
  generationNames?: Record<number, string>; // Kuşak özel isimleri { 1: "1. Kuşak", 2: "2. Kuşak", ... }
  parcels: Parcel[];
  branches: HeirBranch[];
  heirs: Heir[];
  contractConfig?: PartitionContractConfig;
  selectedScenarioMode: 'pure_independent' | 'sibling_consolidation';
  scenarios: {
    pure_independent?: TaksimScenario;
    sibling_consolidation?: TaksimScenario;
  };
  createdAt?: string;
  lastSaved?: string;
}
