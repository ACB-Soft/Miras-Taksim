import {
  Heir,
  Parcel,
  PartitionContractConfig,
  ProjectState,
  TaksimScenario,
} from '../types';
import { formatArea, formatCurrency } from './fractionEngine';

export interface ParcelAllocationDetail {
  parcelId: string;
  il: string;
  ilce: string;
  mahalle: string;
  ada: string;
  parsel: string;
  nitelik: string;
  alanStr: string;
  birimFiyatStr: string;
  degerStr: string;
  tapuSekli: 'Müstakil' | 'Paylı / Müşterek' | 'Tahsis Edilmedi';
  aliciOzet: string;
}

export interface ContractMissingItem {
  id: string;
  label: string;
  section: 'muris' | 'parties' | 'terms';
  inputId?: string;
}

export interface ContractViewModel {
  title: string;
  subtitle: string;
  murisAdSoyad: string;
  murisKimlikDetay: string;
  vefatTarihiStr: string;
  sonYerlesimStr: string;
  verasetBilgisiStr: string;
  duzenlemeTarihiStr: string;
  duzenlemeYeriStr: string;
  noterlikStr: string;
  sozlesmeSekliLabel: string;
  kapsamLabel: string;
  kapsamClause: string;
  sozlesmeSekliClause: string;
  masrafClause: string;
  teslimClause: string;
  ivazOdemeVadesiStr: string;
  parties: Array<{
    index: number;
    id: string;
    adSoyad: string;
    tcKimlik: string;
    adres: string;
    iban?: string;
    temsilTuru: 'asaleten' | 'vekaleten' | 'velayeten' | 'vesayeten';
    temsilOzet: string;
    hisseOrani: string;
    hakEdilenStr: string;
    aldigiDegerStr: string;
    durumOzet: string;
  }>;
  parcelAllocations: ParcelAllocationDetail[];
  equalizationRows: Array<{
    index: number;
    debtorName: string;
    creditorName: string;
    creditorIban?: string;
    amountStr: string;
  }>;
  totalPortfolioStr: string;
  totalIvazStr: string;
  cashOnlyHeirs: Array<{
    adSoyad: string;
    hakEdilenStr: string;
  }>;
  ozelNot?: string;
  tumMirascilarOnayi: boolean;
  isTamTereke: boolean;
  hasActiveScenario: boolean;
}

export function toDateInputValue(val?: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const trMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (trMatch) {
    const [, d, m, y] = trMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return '';
}

export function formatDateFromInput(val: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${d}.${m}.${y}`;
  }
  return trimmed;
}

export function formatContractDateDisplay(
  val: string | undefined,
  fallback: string = '.... / .... / 20....'
): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback;
  return formatDateFromInput(trimmed);
}

export function createDefaultContractConfig(
  project: ProjectState
): PartitionContractConfig {
  const existing = project.contractConfig;

  return {
    murisAdSoyad:
      existing?.murisAdSoyad ??
      (project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
        ? project.rootOwnerName
        : ''),
    murisTcKimlik: existing?.murisTcKimlik ?? '',
    murisAnneBabaAdi: existing?.murisAnneBabaAdi ?? '',
    murisDogumTarihi: existing?.murisDogumTarihi ?? '',
    vefatTarihi: existing?.vefatTarihi ?? '',
    sonYerlesimYeri: existing?.sonYerlesimYeri ?? '',
    verasetMakami: existing?.verasetMakami ?? '',
    verasetBelgeNo: existing?.verasetBelgeNo ?? '',
    verasetTarihi: existing?.verasetTarihi ?? '',
    duzenlemeTarihi: existing?.duzenlemeTarihi ?? '',
    duzenlemeYeri: existing?.duzenlemeYeri ?? '',
    noterlikMakami: existing?.noterlikMakami ?? '',
    taksimKapsami: existing?.taksimKapsami ?? 'kismi_taksim',
    ivazOdemeVadesi:
      existing?.ivazOdemeVadesi ??
      'Tapu devir ve tescil işlemlerinden en geç 3 (üç) iş günü önce',
    teslimEsasi: existing?.teslimEsasi ?? 'tescil_aninda',
    teslimTarihi: existing?.teslimTarihi ?? '',
    masrafPaylasimSekli: existing?.masrafPaylasimSekli ?? 'hisse_orani',
    sozlesmeSekli: 'noter_onayli',
    tumMirascilarOnayi: existing?.tumMirascilarOnayi ?? false,
    ozelNot: existing?.ozelNot ?? '',
    vekilAdSoyad: existing?.vekilAdSoyad ?? '',
    vekilTcKimlik: existing?.vekilTcKimlik ?? '',
    vekaletTarihi: existing?.vekaletTarihi ?? '',
    vekaletNoterlik: existing?.vekaletNoterlik ?? '',
    fiiliTaksimTarihi: existing?.fiiliTaksimTarihi ?? '',
  };
}

export function getContractMissingItems(
  project: ProjectState,
  config: PartitionContractConfig
): {
  items: ContractMissingItem[];
  completedCount: number;
  totalChecks: number;
} {
  const items: ContractMissingItem[] = [];
  const rootName =
    project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
      ? project.rootOwnerName
      : '';
  const hasMurisName = Boolean(config.murisAdSoyad?.trim() || rootName.trim());

  let totalChecks = 9;
  let completedCount = 0;

  if (hasMurisName) completedCount++;
  else
    items.push({
      id: 'murisAdSoyad',
      label: 'Muris Adı Soyadı',
      section: 'muris',
      inputId: 'contract-muris-name',
    });

  if (config.vefatTarihi?.trim()) completedCount++;
  else
    items.push({
      id: 'vefatTarihi',
      label: 'Muris Vefat Tarihi',
      section: 'muris',
      inputId: 'contract-vefat-date',
    });

  if (config.sonYerlesimYeri?.trim()) completedCount++;
  else
    items.push({
      id: 'sonYerlesimYeri',
      label: 'Muris Son Yerleşim Yeri',
      section: 'muris',
      inputId: 'contract-son-yerlesim',
    });

  if (config.verasetMakami?.trim()) completedCount++;
  else
    items.push({
      id: 'verasetMakami',
      label: 'Veraset Makamı',
      section: 'muris',
      inputId: 'contract-veraset-makam',
    });

  if (config.verasetBelgeNo?.trim() && config.verasetTarihi?.trim()) completedCount++;
  else
    items.push({
      id: 'verasetBelge',
      label: 'Veraset Belge No & Tarihi',
      section: 'muris',
      inputId: 'contract-veraset-no',
    });

  if (config.noterlikMakami?.trim()) completedCount++;
  else
    items.push({
      id: 'noterlikMakami',
      label: 'Düzenleyen Noterlik',
      section: 'terms',
      inputId: 'contract-noterlik',
    });

  if (config.duzenlemeYeri?.trim()) completedCount++;
  else
    items.push({
      id: 'duzenlemeYeri',
      label: 'Sözleşme Düzenleme Yeri',
      section: 'terms',
      inputId: 'contract-duzenleme-yeri',
    });

  if (config.duzenlemeTarihi?.trim()) completedCount++;
  else
    items.push({
      id: 'duzenlemeTarihi',
      label: 'Sözleşme Düzenleme Tarihi',
      section: 'terms',
      inputId: 'contract-duzenleme-tarihi',
    });

  if (config.tumMirascilarOnayi) completedCount++;
  else
    items.push({
      id: 'tumMirascilarOnayi',
      label: 'TMK md. 676 Mirasçı Teyidi',
      section: 'parties',
      inputId: 'contract-tmk-onay',
    });

  if (config.teslimEsasi === 'ozel_tarih') {
    totalChecks += 1;
    if (config.teslimTarihi?.trim()) completedCount++;
    else
      items.push({
        id: 'teslimTarihi',
        label: 'Zilyetlik Teslim Tarihi',
        section: 'terms',
        inputId: 'contract-teslim-tarihi',
      });
  }

  if (project.heirs.length > 0) {
    totalChecks += 2;
    const missingTc = project.heirs.filter((h) => !h.tcKimlik?.trim()).length;
    const missingAddr = project.heirs.filter((h) => !h.adres?.trim()).length;

    if (missingTc === 0) completedCount++;
    else
      items.push({
        id: 'heirsTc',
        label: `${missingTc} Mirasçı T.C. Kimlik No`,
        section: 'parties',
      });

    if (missingAddr === 0) completedCount++;
    else
      items.push({
        id: 'heirsAddr',
        label: `${missingAddr} Mirasçı Tebligat Adresi`,
        section: 'parties',
      });

    const missingRepInfo = project.heirs.filter(
      (h) => h.temsilTuru && h.temsilTuru !== 'asaleten' && !h.temsilciBilgisi?.trim()
    ).length;
    if (missingRepInfo > 0) {
      totalChecks += 1;
      items.push({
        id: 'heirsRep',
        label: `${missingRepInfo} Mirasçı Temsilci/Vekâlet Bilgisi`,
        section: 'parties',
      });
    }
  }

  return { items, completedCount, totalChecks };
}

function getActiveScenario(project: ProjectState): TaksimScenario | undefined {
  return project.selectedScenarioMode === 'pure_independent'
    ? project.scenarios.pure_independent
    : project.scenarios.sibling_consolidation;
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTemsilOzet(heir: Heir): {
  temsilTuru: 'asaleten' | 'vekaleten' | 'velayeten' | 'vesayeten';
  temsilOzet: string;
} {
  const tur = heir.temsilTuru || 'asaleten';
  const info = heir.temsilciBilgisi?.trim();
  if (tur === 'asaleten') {
    return { temsilTuru: 'asaleten', temsilOzet: 'Asaleten' };
  }
  const label =
    tur === 'vekaleten'
      ? 'Vekaleten'
      : tur === 'velayeten'
      ? 'Velayeten'
      : 'Vesayeten';
  return {
    temsilTuru: tur,
    temsilOzet: info ? `${label} (${info})` : `${label} (Temsil bilgisi girilmedi)`,
  };
}

export function buildContractData(
  project: ProjectState,
  config: PartitionContractConfig
): ContractViewModel {
  const scenario = getActiveScenario(project);
  const { parcels, heirs, branches } = project;

  const usableRootOwner =
    project.rootOwnerName && project.rootOwnerName !== '1. Kuşak Mülk Sahibi'
      ? project.rootOwnerName
      : '';
  const murisAdSoyad =
    config.murisAdSoyad.trim() || usableRootOwner || '...............................';
  const murisTc = config.murisTcKimlik?.trim();
  const anneBaba = config.murisAnneBabaAdi?.trim();
  const dogum = formatContractDateDisplay(config.murisDogumTarihi, '');
  const kimlikParts = [
    murisTc ? `T.C.: ${murisTc}` : '',
    anneBaba ? `Anne/Baba: ${anneBaba}` : '',
    dogum ? `Doğum: ${dogum}` : '',
  ].filter(Boolean);

  const vefatTarihiStr = formatContractDateDisplay(config.vefatTarihi);
  const sonYerlesimStr =
    config.sonYerlesimYeri?.trim() || '...............................';
  const verasetMakami =
    config.verasetMakami?.trim() || '...............................';
  const verasetNo = config.verasetBelgeNo?.trim() || '...............';
  const verasetTarih = formatContractDateDisplay(config.verasetTarihi);
  const verasetBilgisiStr = `${verasetMakami} tarihli (${verasetTarih}) ve ${verasetNo} sayılı Mirasçılık Belgesi (Veraset İlamı)`;

  const duzenlemeTarihiStr = formatContractDateDisplay(config.duzenlemeTarihi);
  const duzenlemeYeriStr =
    config.duzenlemeYeri?.trim() || '...............................';
  const noterlikStr =
    config.noterlikMakami?.trim() || '............................... Noterliği';

  const isTamTereke = config.taksimKapsami === 'tam_tereke';
  const kapsamLabel = isTamTereke
    ? 'Tüm Terekenin Nihai Taksimi'
    : 'Kısmi Miras Taksimi (Listelenen Taşınmazlar)';

  const kapsamClause = isTamTereke
    ? `İşbu sözleşme, muris ${murisAdSoyad}’dan mirasçılara elbirliği halinde intikal eden terekenin tamamını kapsamakta olup, Madde 3’te dökümü yer alan taşınmazlar ve kararlaştırılan denkleştirme bedelleri ile tereke tam olarak tasfiye edilmektedir.`
    : `İşbu sözleşme, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi kapsamında kısmi miras taksimi niteliğinde olup münhasıran Madde 3’te ada ve parsel bilgileri yer alan taşınmazları kapsamaktadır. İşbu sözleşmede sayılmayan taşınır mallar, araçlar, banka hesapları ve sair tereke hakları bakımından mirasçıların yasal hakları saklıdır.`;

  const sozlesmeSekliLabel =
    'Noter Onaylı Miras Taksim Sözleşmesi (TMK md. 676 · Tapu Sicil Tüzüğü md. 20/b)';

  const sozlesmeSekliClause =
    `İşbu Miras Taksim Sözleşmesi, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi ve Tapu Sicil Tüzüğü’nün 20/b maddesi uyarınca ${noterlikStr} huzurunda tüm mirasçıların (veya özel yetkili vekil/yasal temsilcilerinin) kimlik tespiti ve imza onayı ile noter onaylı şekilde düzenlenmiştir.`;

  let masrafClause =
    'İşbu sözleşmenin uygulanmasından, noter harç ve giderlerinden ve tapu müdürlüklerindeki devir/tescil işlemlerinden doğacak tüm harç, vergi ve döner sermaye giderleri mirasçılar tarafından veraset ilamındaki miras payları oranında karşılanacaktır.';
  if (config.masrafPaylasimSekli === 'esit') {
    masrafClause =
      'İşbu sözleşmenin uygulanmasından, noter harç ve giderlerinden ve tapu müdürlüklerindeki devir/tescil işlemlerinden doğacak tüm harç, vergi ve döner sermaye giderleri tüm mirasçılar arasında eşit olarak karşılanacaktır.';
  } else if (config.masrafPaylasimSekli === 'alan_odeyecek') {
    masrafClause =
      'Her bir taşınmazın tapu devir ve tescil işlemlerine ilişkin harç, vergi ve döner sermaye masrafları münhasıran ilgili taşınmazı iktisap eden mirasçı veya müşterek paydaşlar tarafından; noterlik düzenleme/imza onay giderleri ise paydaşlarca eşit olarak karşılanacaktır.';
  }

  let teslimClause =
    'Sözleşmeye konu taşınmazların fiili zilyetliği, tüm gelir ve gider sorumlulukları ile birlikte tapu sicilinde tescil işleminin tamamlandığı tarihte iktisap eden mirasçı(lar)a devir ve teslim edilecektir.';
  if (config.teslimEsasi === 'imza_aninda') {
    teslimClause =
      'Sözleşmeye konu taşınmazların fiili zilyetliği, işbu sözleşmenin noterlikte imza altına alındığı tarihten itibaren başkaca bir ihtara gerek olmaksızın iktisap eden mirasçı(lar)a geçmiş sayılacaktır.';
  } else if (config.teslimEsasi === 'ozel_tarih') {
    const teslimTarihiStr = formatContractDateDisplay(config.teslimTarihi);
    teslimClause = `Sözleşmeye konu taşınmazların fiili zilyetliği ve kullanım tasarrufu, en geç ${teslimTarihiStr} tarihinde eksiksiz ve boş olarak iktisap eden mirasçı(lar)a devir ve teslim edilecektir.`;
  }

  const ivazOdemeVadesiStr =
    config.ivazOdemeVadesi?.trim() ||
    'Tapu devir ve tescil işlemlerinden en geç 3 (üç) iş günü önce';

  const totalPortfolioTL = parcels.reduce(
    (sum, p) => sum + (Number(p.toplamDegerTL) || 0),
    0
  );

  const parties = heirs.map((heir: Heir, idx: number) => {
    const balance = scenario?.balances.find((b) => b.heirId === heir.id);
    const hakEdilenVal = balance?.hakEdilenTL ?? heir.hakEdilenTL ?? 0;
    const aldigiVal = balance?.aldigiParsellerDegeriTL ?? 0;
    const { temsilTuru, temsilOzet } = formatTemsilOzet(heir);

    let durumOzet = 'Hesaplanmadı';
    if (balance) {
      if (balance.durum === 'borclu') {
        durumOzet = `+${formatCurrency(balance.netFarkTL)} İvaz Ödeyecek`;
      } else if (balance.durum === 'alacakli') {
        durumOzet = `-${formatCurrency(Math.abs(balance.netFarkTL))} İvaz Tahsil Edecek`;
      } else {
        durumOzet = 'Tam Denk (0,00 TL)';
      }
    }

    return {
      index: idx + 1,
      id: heir.id,
      adSoyad: heir.adSoyad,
      tcKimlik: heir.tcKimlik?.trim() || '...........................',
      adres:
        heir.adres?.trim() ||
        '........................................................',
      iban: heir.iban?.trim() || undefined,
      temsilTuru,
      temsilOzet,
      hisseOrani: heir.hisseOrani,
      hakEdilenStr: formatCurrency(hakEdilenVal),
      aldigiDegerStr: formatCurrency(aldigiVal),
      durumOzet,
    };
  });

  const parcelAllocations: ParcelAllocationDetail[] = parcels.map((p: Parcel) => {
    let tapuSekli: 'Müstakil' | 'Paylı / Müşterek' | 'Tahsis Edilmedi' =
      'Tahsis Edilmedi';
    let aliciOzet = 'Henüz tahsis edilmedi';

    if (scenario) {
      const jointIds = scenario.jointParcels?.[p.id];
      if (jointIds && jointIds.length > 1) {
        tapuSekli = 'Paylı / Müşterek';
        const jointNames = heirs
          .filter((h) => jointIds.includes(h.id))
          .map((h) => `${h.adSoyad} (${h.kolIciPayOrani || h.hisseOrani})`);
        const branchId = scenario.branchAssignments?.[p.id];
        const branch = branches.find((b) => b.id === branchId);
        aliciOzet = branch
          ? `${branch.adSoyad} Ortaklığı: ${jointNames.join(', ')}`
          : jointNames.join(', ');
      } else {
        const owner = heirs.find((h) => scenario.assignments[h.id]?.includes(p.id));
        if (owner) {
          tapuSekli = 'Müstakil';
          aliciOzet = `${owner.adSoyad} (Tam Mülkiyet)`;
        }
      }
    }

    const unitPriceVal = Number(p.birimFiyatTL) || 0;

    return {
      parcelId: p.id,
      il: p.il?.trim() || '-',
      ilce: p.ilce?.trim() || '-',
      mahalle: p.mahalle?.trim() || p.mevkii?.trim() || '-',
      ada: p.ada?.trim() || '-',
      parsel: p.parselNo?.trim() || '-',
      nitelik: p.nitelik || 'Taşınmaz',
      alanStr: formatArea(p.alanM2),
      birimFiyatStr: unitPriceVal > 0 ? `${formatCurrency(unitPriceVal)}/m²` : '-',
      degerStr: formatCurrency(p.toplamDegerTL),
      tapuSekli,
      aliciOzet,
    };
  });

  const equalizationRows = (scenario?.equalizationItems || []).map((item, idx) => {
    const creditor = heirs.find((h) => h.id === item.creditorId);
    return {
      index: idx + 1,
      debtorName: item.debtorName,
      creditorName: item.creditorName,
      creditorIban: creditor?.iban?.trim() || undefined,
      amountStr: formatCurrency(item.amountTL),
    };
  });

  const cashOnlyHeirs = (scenario?.balances || [])
    .filter(
      (b) =>
        b.sadeceNakitIstiyor ||
        (b.aldigiParsellerDegeriTL === 0 && b.hakEdilenTL > 0)
    )
    .map((b) => ({
      adSoyad: b.heirName,
      hakEdilenStr: formatCurrency(b.hakEdilenTL),
    }));

  return {
    title: 'NOTER ONAYLI MİRAS TAKSİM SÖZLEŞMESİ',
    subtitle:
      '(4721 Sayılı Türk Medeni Kanunu md. 676 ve Tapu Sicil Tüzüğü md. 20/b Uyarınca Düzenlenen Rızai Paylaşma Sözleşmesi)',
    murisAdSoyad,
    murisKimlikDetay: kimlikParts.join(' · '),
    vefatTarihiStr,
    sonYerlesimStr,
    verasetBilgisiStr,
    duzenlemeTarihiStr,
    duzenlemeYeriStr,
    noterlikStr,
    sozlesmeSekliLabel,
    kapsamLabel,
    kapsamClause,
    sozlesmeSekliClause,
    masrafClause,
    teslimClause,
    ivazOdemeVadesiStr,
    parties,
    parcelAllocations,
    equalizationRows,
    totalPortfolioStr: formatCurrency(totalPortfolioTL),
    totalIvazStr: formatCurrency(scenario?.totalIvazAmountTL || 0),
    cashOnlyHeirs,
    ozelNot: config.ozelNot?.trim() || undefined,
    tumMirascilarOnayi: config.tumMirascilarOnayi,
    isTamTereke,
    hasActiveScenario: Boolean(scenario),
  };
}

export function numberToTurkishWords(num: number): string {
  const n = Math.max(1, Math.floor(num));
  const ones = [
    '',
    'bir',
    'iki',
    'üç',
    'dört',
    'beş',
    'altı',
    'yedi',
    'sekiz',
    'dokuz',
  ];
  const tens = [
    '',
    'on',
    'yirmi',
    'otuz',
    'kırk',
    'elli',
    'altmış',
    'yetmiş',
    'seksen',
    'doksan',
  ];
  if (n < 10) return ones[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o > 0 ? `${tens[t]} ${ones[o]}` : tens[t];
  }
  return String(n);
}

export function estimateContractPageCount(vm: ContractViewModel): number {
  const baseScore =
    32 +
    vm.parties.length * 4 +
    vm.parcelAllocations.length * 4 +
    vm.equalizationRows.length * 3 +
    Math.ceil(vm.parties.length / 2) * 5;
  return Math.max(2, Math.ceil(baseScore / 42));
}

export function generateTmk676ContractText(
  project: ProjectState,
  config: PartitionContractConfig,
  pageCountOverride?: number
): string {
  const vm = buildContractData(project, config);
  const totalPages = Math.max(1, pageCountOverride || estimateContractPageCount(vm));
  const totalPagesWords = numberToTurkishWords(totalPages);

  const partyLines = vm.parties
    .map(
      (p) =>
        `${p.index}. ${p.adSoyad} (${p.temsilOzet})\n` +
        `   T.C. Kimlik No : ${p.tcKimlik} | Miras Payı: ${p.hisseOrani} | Hak Edişi: ${p.hakEdilenStr}\n` +
        `   Tebligat Adresi: ${p.adres}`
    )
    .join('\n');

  const parcelLines =
    vm.parcelAllocations.length > 0
      ? vm.parcelAllocations
          .map(
            (pa, idx) =>
              `${idx + 1}. İl: ${pa.il} | İlçe: ${pa.ilce} | Mahalle: ${pa.mahalle} | Ada: ${pa.ada} | Parsel: ${pa.parsel} | Nitelik: ${pa.nitelik}\n` +
              `   Alan: ${pa.alanStr} | Birim Fiyat: ${pa.birimFiyatStr} | Taksim Değeri: ${pa.degerStr}\n` +
              `   Tescil Biçimi: ${pa.tapuSekli} | İktisap Eden Malik(ler): ${pa.aliciOzet}`
          )
          .join('\n')
      : '  (Taşınmaz paylaşım bilgisi bulunamadı.)';

  const ivazLines =
    vm.equalizationRows.length > 0
      ? vm.equalizationRows
          .map(
            (r) =>
              `${r.index}. Borçlu: ${r.debtorName} -> Alacaklı: ${r.creditorName} : ${r.amountStr}` +
              (r.creditorIban ? ` (Alacaklı IBAN: ${r.creditorIban})` : '')
          )
          .join('\n')
      : '  Taşınmaz değerleri paylara denk geldiğinden nakit denkleştirme (ivaz) ödemesi doğmamıştır.';

  const cashOnlySection =
    vm.cashOnlyHeirs.length > 0
      ? `\n3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar:\n` +
        `Mirasçılardan ${vm.cashOnlyHeirs
          .map((c) => `${c.adSoyad} (Hak Edişi: ${c.hakEdilenStr})`)
          .join(', ')}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip, veraset paylarına tekabül eden hak edişlerini yukarıda gösterilen nakit ivaz bedeli olarak diğer paydaşlardan tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.\n`
      : '';

  const extraNoteSection = vm.ozelNot
    ? `\n3.4. Özel Şartlar ve Tarafların Ek Mutabakatı:\n${vm.ozelNot}\n`
    : '';

  const ibraSentence = vm.isTamTereke
    ? 'Taraflar, işbu sözleşmede kararlaştırılan taşınmaz tahsisleri ve ivaz ödemelerinin eksiksiz ifa edilmesi kaydıyla muris terekesi yönünden birbirlerini gayrikabili rücu ibra ettiklerini beyan ederler.'
    : 'Taraflar, işbu sözleşme kapsamındaki taşınmazların değerlemesi ve paylaşımı yönünden birbirlerini ibra ettiklerini; sözleşme kapsamı dışında kalan sair tereke varlıkları üzerindeki miras haklarının ise saklı olduğunu kabul ederler.';

  const signatureGrid = vm.parties
    .map(
      (p) =>
        `MİRASÇI ${p.index}: ${p.adSoyad} (${p.temsilOzet})\nT.C. Kimlik No: ${p.tcKimlik}\nİmza: [ .............................. ]\n`
    )
    .join('\n');

  return `
${vm.title}
${vm.subtitle}

MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ
1.1. Mirasbırakan (Muris):
${vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri ${vm.sonYerlesimStr} olan muris ${vm.murisAdSoyad}${vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen ${vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:

1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):
${partyLines}

MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI
2.1. İşbu sözleşmenin konusu; muris ${vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.
2.2. Kapsam: ${vm.kapsamClause}

MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI
Terekeye dahil taşınmazların toplam taksim değeri ${vm.totalPortfolioStr}, taraflar arasında hesaplanan toplam nakit denkleştirme (ivaz) tutarı ${vm.totalIvazStr} olarak tespit edilmiştir.

3.1. Taşınmazların Özgülenme (Tahsis) Planı:
Taraflar, aşağıda il, ilçe, mahalle, ada, parsel, yüzölçümü, birim fiyat ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:
${parcelLines}

3.2. Nakit Denkleştirme (İvaz) Ödeme Planı:
Taşınmaz değerleri arasındaki farkların giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, ${vm.ivazOdemeVadesiStr} alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:
${ivazLines}
${cashOnlySection}${extraNoteSection}
MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ, TAPU TESCİLİ VE İFA YÜKÜMLÜLÜĞÜ
4.1. İşbu noter onaylı sözleşmenin tüm mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Tapu Sicil Tüzüğü’nün 20/b maddesi gereğince sözleşme, iktisap eden mirasçı(lar) adına ilgili Tapu Müdürlüklerinde doğrudan tescil talebine esas teşkil eder; gerekli görülmesi halinde tüm taraflar tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini kabul ve taahhüt ederler.
4.2. Taraflar, sözleşmede kendilerine tahsis edilmeyen taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını taahhüt eder. Mirasçılardan birinin sözleşme gereğince tapu devir veya tescil yükümlülüğünü yerine getirmekten kaçınması halinde, diğer mirasçı(lar) işbu noter onaylı sözleşmeye dayanarak Tapu İptali ve Tescil Davası açma ve cebri icra yoluyla tescil talep etme hakkına sahiptir.

MADDE 5: ÖZGÜR İRADE, DEĞER KABULÜ, SAKLI PAY VE İBRA BEYANI
Taraflar, taksime konu taşınmazların rayiç değerlerini ve yüzölçümlerini bilerek ve inceleyerek işbu paylaşım planına serbest iradeleriyle rıza gösterdiklerini; sözleşmenin kurulmasında herhangi bir hata, hile, korkutma (irade fesadı) veya aşırı yararlanma (gabin) bulunmadığını, saklı pay kurallarına ve mirasta denkleştirme esaslarına aykırılık iddiasında bulunmayacaklarını kabul ederler. ${ibraSentence}

MADDE 6: ZİLYETLİK TESLİMİ, VERGİ, TAPU HARÇLARI VE NOTER GİDERLERİ
6.1. Zilyetlik ve Kullanım Teslimi: ${vm.teslimClause}
6.2. Veraset ve İntikal Vergisi yönünden murisin terekesine ilişkin yasal yükümlülükler miras payları oranında yerine getirilir. ${vm.masrafClause}

MADDE 7: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME
Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli mahkemeler ile murisin son yerleşim yeri (${vm.sonYerlesimStr}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.

MADDE 8: NOTER ONAYI, YÜRÜRLÜK VE İMZA BLOĞU
8.1. ${vm.sozlesmeSekliClause}
8.2. Her sayfası taraflarca paraflanıp alt kısımları sayfa numarası ile sıralanan, toplam ${totalPages} (${totalPagesWords}) sayfadan ve 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${vm.duzenlemeTarihiStr} tarihinde ${vm.duzenlemeYeriStr} mahallinde, ${vm.noterlikStr} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.

İMZA BLOĞU (TÜM MİRASÇILAR / TEMSİLCİLERİ):
${signatureGrid}
NOTERLİK ONAY / İMZA TASDİK ŞERHİ ALANI:
Düzenleyen Noterlik : ${vm.noterlikStr}
Yevmiye No / Tarih  : ........................... / ${vm.duzenlemeTarihiStr}
Noter İmza ve Mühür : [ ........................................... ]

Sayfa 1 / ${totalPages}
`.trim();
}

export function generateTmk676ContractWordDoc(
  project: ProjectState,
  config: PartitionContractConfig,
  pageCountOverride?: number
): string {
  const vm = buildContractData(project, config);
  const totalPages = Math.max(1, pageCountOverride || estimateContractPageCount(vm));
  const totalPagesWords = numberToTurkishWords(totalPages);

  const partyRowsHtml = vm.parties
    .map(
      (p) => `
      <tr>
        <td style="text-align:center;">${p.index}</td>
        <td>${escapeHtml(p.adSoyad)}<br/><span>${escapeHtml(p.temsilOzet)}</span></td>
        <td style="font-family:Consolas,monospace;">${escapeHtml(p.tcKimlik)}</td>
        <td>${escapeHtml(p.adres)}</td>
        <td style="text-align:center;font-family:Consolas,monospace;">${escapeHtml(p.hisseOrani)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(p.hakEdilenStr)}</td>
      </tr>`
    )
    .join('');

  const parcelRowsHtml =
    vm.parcelAllocations.length > 0
      ? vm.parcelAllocations
          .map(
            (pa, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(pa.il)}</td>
        <td>${escapeHtml(pa.ilce)}</td>
        <td>${escapeHtml(pa.mahalle)}</td>
        <td style="text-align:center;font-family:Consolas,monospace;">${escapeHtml(pa.ada)}</td>
        <td style="text-align:center;font-family:Consolas,monospace;">${escapeHtml(pa.parsel)}</td>
        <td>${escapeHtml(pa.nitelik)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.alanStr)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.birimFiyatStr)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.degerStr)}</td>
        <td>${escapeHtml(pa.tapuSekli)} — ${escapeHtml(pa.aliciOzet)}</td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="11" style="text-align:center;">Taşınmaz paylaşım kaydı bulunamadı.</td></tr>`;

  const ivazHtml =
    vm.equalizationRows.length > 0
      ? `
      <table>
        <thead>
          <tr>
            <th style="width:40px;text-align:center;">Sıra</th>
            <th>Ödeyecek Borçlu Mirasçı</th>
            <th>Tahsil Edecek Alacaklı Mirasçı</th>
            <th style="text-align:right;">Denkleştirme Tutarı</th>
          </tr>
        </thead>
        <tbody>
          ${vm.equalizationRows
            .map(
              (r) => `
            <tr>
              <td style="text-align:center;">${r.index}</td>
              <td>${escapeHtml(r.debtorName)}</td>
              <td>${escapeHtml(r.creditorName)}${r.creditorIban ? `<br/><span style="font-family:Consolas,monospace;">IBAN: ${escapeHtml(r.creditorIban)}</span>` : ''}</td>
              <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(r.amountStr)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`
      : `<p>Taşınmaz değerleri miras paylarına denk geldiğinden herhangi bir nakit denkleştirme (ivaz) ödemesi gerekmemektedir.</p>`;

  const cashOnlyHtml =
    vm.cashOnlyHeirs.length > 0
      ? `<p>3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar: Mirasçılardan ${escapeHtml(
          vm.cashOnlyHeirs.map((c) => `${c.adSoyad} (${c.hakEdilenStr})`).join(', ')
        )}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip hak edişlerinin tamamını yukarıda belirtilen nakit ivaz kapsamında tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.</p>`
      : '';

  const specialNoteHtml = vm.ozelNot
    ? `<p>3.4. Özel Şartlar ve Tarafların Ek Mutabakatı: ${escapeHtml(vm.ozelNot)}</p>`
    : '';

  const ibraSentence = vm.isTamTereke
    ? 'Taraflar, işbu sözleşmede kararlaştırılan taşınmaz tahsisleri ve ivaz ödemelerinin eksiksiz ifa edilmesi kaydıyla muris terekesi yönünden birbirlerini gayrikabili rücu ibra ettiklerini beyan ederler.'
    : 'Taraflar, işbu sözleşme kapsamındaki taşınmazların değerlemesi ve paylaşımı yönünden birbirlerini ibra ettiklerini; sözleşme kapsamı dışında kalan sair tereke varlıkları üzerindeki miras haklarının ise saklı olduğunu kabul ederler.';

  const signatureRowsHtml: string[] = [];
  for (let i = 0; i < vm.parties.length; i += 2) {
    const p1 = vm.parties[i];
    const p2 = vm.parties[i + 1];
    signatureRowsHtml.push(`
      <tr>
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #94a3b8;">
          <p style="margin:0 0 2px 0;">MİRASÇI ${p1.index}: ${escapeHtml(p1.adSoyad)}</p>
          <p style="margin:0 0 4px 0;">${escapeHtml(p1.temsilOzet)}</p>
          <p style="margin:0 0 18px 0;">T.C. Kimlik No: ${escapeHtml(p1.tcKimlik)} · Pay: ${escapeHtml(p1.hisseOrani)}</p>
          <p style="margin:0;">İmza: ..............................................</p>
        </td>
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #94a3b8;">
          ${
            p2
              ? `<p style="margin:0 0 2px 0;">MİRASÇI ${p2.index}: ${escapeHtml(p2.adSoyad)}</p>
                 <p style="margin:0 0 4px 0;">${escapeHtml(p2.temsilOzet)}</p>
                 <p style="margin:0 0 18px 0;">T.C. Kimlik No: ${escapeHtml(p2.tcKimlik)} · Pay: ${escapeHtml(p2.hisseOrani)}</p>
                 <p style="margin:0;">İmza: ..............................................</p>`
              : '&nbsp;'
          }
        </td>
      </tr>
    `);
  }

  return `\ufeff<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="tr">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(vm.title)}</title>
<style>
  @page {
    size: A4;
    margin: 1.8cm 1.5cm 2.0cm 1.5cm;
    @bottom-center {
      content: "Sayfa " counter(page) " / " counter(pages);
      font-family: "Times New Roman", Georgia, serif;
      font-size: 11pt;
      color: #0f172a;
    }
  }
  @page WordSection1 {
    size: A4;
    margin: 1.8cm 1.5cm 2.0cm 1.5cm;
    mso-header-margin: 1.0cm;
    mso-footer-margin: 1.0cm;
    mso-footer: f1;
  }
  div.WordSection1 { page: WordSection1; }
  body, h1, h2, p, table, th, td, div, span {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 11pt;
    line-height: 1.5;
    color: #0f172a;
    font-weight: normal;
  }
  h1 { text-align: center; margin: 0 0 4px 0; text-transform: uppercase; }
  .subtitle { text-align: center; margin: 0 0 14px 0; padding-bottom: 8px; border-bottom: 1px solid #94a3b8; }
  h2 { margin: 16px 0 6px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; text-transform: uppercase; }
  p { margin: 6px 0; text-align: justify; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; }
  th, td { border: 1px solid #94a3b8; padding: 5px 6px; text-align: left; vertical-align: top; }
  th { background-color: #f8fafc; }
  p.MsoFooter, div.MsoFooter { margin: 0; text-align: center; font-size: 11pt; color: #334155; }
</style>
</head>
<body>
<div class="WordSection1">
  <h1>${escapeHtml(vm.title)}</h1>
  <div class="subtitle">${escapeHtml(vm.subtitle)}</div>

  <h2>MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ</h2>
  <p>1.1. Mirasbırakan (Muris): ${escapeHtml(vm.vefatTarihiStr)} tarihinde vefat eden, son yerleşim yeri ${escapeHtml(vm.sonYerlesimStr)} olan muris ${escapeHtml(vm.murisAdSoyad)}${vm.murisKimlikDetay ? ` (${escapeHtml(vm.murisKimlikDetay)})` : ''} hakkında tanzim edilen ${escapeHtml(vm.verasetBilgisiStr)} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:</p>
  <p>1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):</p>
  <table>
    <thead>
      <tr>
        <th style="width:32px;text-align:center;">No</th>
        <th>Adı Soyadı / Temsil</th>
        <th>T.C. Kimlik No</th>
        <th>Tebligat Adresi</th>
        <th style="text-align:center;">Pay</th>
        <th style="text-align:right;">Hak Edişi</th>
      </tr>
    </thead>
    <tbody>
      ${partyRowsHtml}
    </tbody>
  </table>

  <h2>MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI</h2>
  <p>2.1. İşbu sözleşmenin konusu; muris ${escapeHtml(vm.murisAdSoyad)}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.</p>
  <p>2.2. Kapsam: ${escapeHtml(vm.kapsamClause)}</p>

  <h2>MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI</h2>
  <p>Terekeye dahil taşınmazların toplam taksim değeri ${escapeHtml(vm.totalPortfolioStr)}, taraflar arasında hesaplanan toplam nakit denkleştirme (ivaz) tutarı ${escapeHtml(vm.totalIvazStr)} olarak tespit edilmiştir.</p>
  <p>3.1. Taşınmazların Özgülenme (Tahsis) Planı: Taraflar, aşağıda il, ilçe, mahalle, ada, parsel, yüzölçümü, birim fiyat ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:</p>
  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">No</th>
        <th>İl</th>
        <th>İlçe</th>
        <th>Mahalle</th>
        <th style="text-align:center;">Ada</th>
        <th style="text-align:center;">Parsel</th>
        <th>Nitelik</th>
        <th style="text-align:right;">Alan</th>
        <th style="text-align:right;">Birim Fiyat</th>
        <th style="text-align:right;">Taksim Değeri</th>
        <th>Tescil Biçimi ve İktisap Eden(ler)</th>
      </tr>
    </thead>
    <tbody>
      ${parcelRowsHtml}
    </tbody>
  </table>
  <p>3.2. Nakit Denkleştirme (İvaz) Ödeme Planı: Değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, ${escapeHtml(vm.ivazOdemeVadesiStr)} alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:</p>
  ${ivazHtml}
  ${cashOnlyHtml}
  ${specialNoteHtml}

  <h2>MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ, TAPU TESCİLİ VE İFA YÜKÜMLÜLÜĞÜ</h2>
  <p>4.1. İşbu noter onaylı sözleşmenin bütün mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Tapu Sicil Tüzüğü’nün 20/b maddesi gereğince sözleşme, iktisap eden mirasçı(lar) adına ilgili Tapu Müdürlüklerinde doğrudan tescil talebine esas teşkil eder; gerekli görülmesi halinde tüm taraflar tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini kabul ve taahhüt ederler.</p>
  <p>4.2. Taraflar, sözleşmede kendilerine tahsis edilmeyen taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını taahhüt eder. Mirasçılardan birinin sözleşme gereğince tapu devir veya tescil yükümlülüğünü yerine getirmekten kaçınması halinde, diğer mirasçı(lar) işbu noter onaylı sözleşmeye dayanarak Tapu İptali ve Tescil Davası açma ve cebri icra yoluyla tescil talep etme hakkına sahiptir.</p>

  <h2>MADDE 5: ÖZGÜR İRADE, DEĞER KABULÜ, SAKLI PAY VE İBRA BEYANI</h2>
  <p>Taraflar, taksime konu taşınmazların rayiç değerlerini ve yüzölçümlerini bilerek ve inceleyerek işbu paylaşım planına serbest iradeleriyle rıza gösterdiklerini; sözleşmenin kurulmasında herhangi bir hata, hile, korkutma (irade fesadı) veya aşırı yararlanma (gabin) bulunmadığını, saklı pay kurallarına ve mirasta denkleştirme esaslarına aykırılık iddiasında bulunmayacaklarını kabul ederler. ${escapeHtml(ibraSentence)}</p>

  <h2>MADDE 6: ZİLYETLİK TESLİMİ, VERGİ, TAPU HARÇLARI VE NOTER GİDERLERİ</h2>
  <p>6.1. Zilyetlik ve Kullanım Teslimi: ${escapeHtml(vm.teslimClause)}</p>
  <p>6.2. Vergi ve Masraflar: Veraset ve İntikal Vergisi yönünden murisin terekesine ilişkin yasal yükümlülükler miras payları oranında yerine getirilir. ${escapeHtml(vm.masrafClause)}</p>

  <h2>MADDE 7: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME</h2>
  <p>Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli mahkemeler ile murisin son yerleşim yeri (${escapeHtml(vm.sonYerlesimStr)}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.</p>

  <h2>MADDE 8: NOTER ONAYI, YÜRÜRLÜK VE İMZA BLOĞU</h2>
  <p>8.1. ${escapeHtml(vm.sozlesmeSekliClause)}</p>
  <p>8.2. Her sayfası taraflarca paraflanıp alt kısımları sayfa numarası ile sıralanan, toplam ${totalPages} (${escapeHtml(totalPagesWords)}) sayfadan ve 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${escapeHtml(vm.duzenlemeTarihiStr)} tarihinde ${escapeHtml(vm.duzenlemeYeriStr)} mahallinde, ${escapeHtml(vm.noterlikStr)} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.</p>

  <table style="margin-top:14px;">
    <tbody>
      ${signatureRowsHtml.join('')}
    </tbody>
  </table>

  <table style="margin-top:12px;">
    <tbody>
      <tr>
        <th colspan="2" style="text-align:center;">NOTERLİK ONAY VE İMZA TASDİK ŞERHİ</th>
      </tr>
      <tr>
        <td style="width:55%;">Düzenleyen Noterlik: ${escapeHtml(vm.noterlikStr)}<br/>Yevmiye No / Tarih: ..................... / ${escapeHtml(vm.duzenlemeTarihiStr)}</td>
        <td style="width:45%;height:56px;">Noter İmza ve Mührü:</td>
      </tr>
    </tbody>
  </table>

  <div style="mso-element:footer;" id="f1">
    <p class="MsoFooter">
      Sayfa
      <!--[if supportFields]><span style="mso-element:field-begin"></span> PAGE <span style="mso-element:field-separator"></span><![endif]-->1<!--[if supportFields]><span style="mso-element:field-end"></span><![endif]-->
      /
      <!--[if supportFields]><span style="mso-element:field-begin"></span> NUMPAGES <span style="mso-element:field-separator"></span><![endif]-->${totalPages}<!--[if supportFields]><span style="mso-element:field-end"></span><![endif]-->
    </p>
  </div>
</div>
</body>
</html>`;
}

