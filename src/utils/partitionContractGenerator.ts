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
  adaParsel: string;
  konum: string;
  nitelik: string;
  alanStr: string;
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
    const loc =
      [p.il, p.ilce, p.mahalle].filter(Boolean).join(' / ') || p.mevkii || '-';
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

    return {
      parcelId: p.id,
      adaParsel: `Ada ${p.ada} / Parsel ${p.parselNo}`,
      konum: loc,
      nitelik: p.nitelik || 'Taşınmaz',
      alanStr: formatArea(p.alanM2),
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

export function generateTmk676ContractText(
  project: ProjectState,
  config: PartitionContractConfig
): string {
  const vm = buildContractData(project, config);

  const partyLines = vm.parties
    .map(
      (p) =>
        `${p.index}. ${p.adSoyad} [${p.temsilOzet}]\n` +
        `   T.C. Kimlik No : ${p.tcKimlik} | Miras Payı: ${p.hisseOrani} | Hak Edişi: ${p.hakEdilenStr}\n` +
        `   Tebligat Adresi: ${p.adres}` +
        (p.iban ? `\n   IBAN Hesap No  : ${p.iban}` : '')
    )
    .join('\n');

  const parcelLines =
    vm.parcelAllocations.length > 0
      ? vm.parcelAllocations
          .map(
            (pa, idx) =>
              `${idx + 1}. ${pa.adaParsel} (${pa.konum}) - Nitelik: ${pa.nitelik}, Alan: ${pa.alanStr}, Taksim Değeri: ${pa.degerStr}\n` +
              `   Tescil Biçimi: ${pa.tapuSekli} | İktisap Eden Malik(ler): ${pa.aliciOzet}`
          )
          .join('\n')
      : '  (Taşınmaz paylaşım bilgisi bulunamadı.)';

  const ivazLines =
    vm.equalizationRows.length > 0
      ? vm.equalizationRows
          .map(
            (r) =>
              `${r.index}. [BORÇLU] ${r.debtorName} ---> [ALACAKLI] ${r.creditorName} : ${r.amountStr}` +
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

DÜZENLEME ŞEKLİ    : ${vm.sozlesmeSekliLabel}
DÜZENLEYEN NOTERLİK: ${vm.noterlikStr}
TAKSİM KAPSAMI     : ${vm.kapsamLabel}
YER VE TARİH       : ${vm.duzenlemeYeriStr} — ${vm.duzenlemeTarihiStr}

MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ
1.1. Mirasbırakan (Muris):
${vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri ${vm.sonYerlesimStr} olan muris ${vm.murisAdSoyad}${vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen ${vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:

1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):
${partyLines}

MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI
2.1. İşbu sözleşmenin konusu; muris ${vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.
2.2. Kapsam: ${vm.kapsamClause}

MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI
Toplam Tereke Taşınmaz Değeri: ${vm.totalPortfolioStr} | Toplam Nakit İvaz Tutarı: ${vm.totalIvazStr}

3.1. Taşınmazların Özgülenme (Tahsis) Planı:
Taraflar, aşağıda ada, parsel, yüzölçümü ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:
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
8.2. Toplam 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${vm.duzenlemeTarihiStr} tarihinde ${vm.duzenlemeYeriStr} mahallinde, ${vm.noterlikStr} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.

İMZA BLOĞU (TÜM MİRASÇILAR / TEMSİLCİLERİ):
${signatureGrid}
NOTERLİK ONAY / İMZA TASDİK ŞERHİ ALANI:
Düzenleyen Noterlik : ${vm.noterlikStr}
Yevmiye No / Tarih  : ........................... / ${vm.duzenlemeTarihiStr}
Noter İmza ve Mühür : [ ........................................... ]
`.trim();
}

export function generateTmk676ContractWordDoc(
  project: ProjectState,
  config: PartitionContractConfig
): string {
  const vm = buildContractData(project, config);

  const partyRowsHtml = vm.parties
    .map(
      (p) => `
      <tr>
        <td style="text-align:center;">${p.index}</td>
        <td><strong>${escapeHtml(p.adSoyad)}</strong><br/><span style="font-size:8.5pt;color:#475569;">${escapeHtml(p.temsilOzet)}</span></td>
        <td style="font-family:Consolas,monospace;">${escapeHtml(p.tcKimlik)}</td>
        <td>${escapeHtml(p.adres)}${p.iban ? `<br/><span style="font-size:8.5pt;font-family:Consolas,monospace;">IBAN: ${escapeHtml(p.iban)}</span>` : ''}</td>
        <td style="text-align:center;font-family:Consolas,monospace;"><strong>${escapeHtml(p.hisseOrani)}</strong></td>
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
        <td><strong>${escapeHtml(pa.adaParsel)}</strong><br/><span style="font-size:9pt;color:#475569;">${escapeHtml(pa.konum)}</span></td>
        <td>${escapeHtml(pa.nitelik)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.alanStr)}</td>
        <td style="text-align:right;font-family:Consolas,monospace;">${escapeHtml(pa.degerStr)}</td>
        <td><strong>${escapeHtml(pa.tapuSekli)}</strong><br/><span style="font-size:9pt;">${escapeHtml(pa.aliciOzet)}</span></td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#64748b;">Taşınmaz paylaşım kaydı bulunamadı.</td></tr>`;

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
              <td>${escapeHtml(r.creditorName)}${r.creditorIban ? `<br/><span style="font-size:8.5pt;font-family:Consolas,monospace;color:#475569;">IBAN: ${escapeHtml(r.creditorIban)}</span>` : ''}</td>
              <td style="text-align:right;font-family:Consolas,monospace;"><strong>${escapeHtml(r.amountStr)}</strong></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`
      : `<p>Taşınmaz değerleri miras paylarına denk geldiğinden herhangi bir nakit denkleştirme (ivaz) ödemesi gerekmemektedir.</p>`;

  const cashOnlyHtml =
    vm.cashOnlyHeirs.length > 0
      ? `<p><strong>3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar:</strong> Mirasçılardan ${escapeHtml(
          vm.cashOnlyHeirs.map((c) => `${c.adSoyad} (${c.hakEdilenStr})`).join(', ')
        )}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip hak edişlerinin tamamını yukarıda belirtilen nakit ivaz kapsamında tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.</p>`
      : '';

  const specialNoteHtml = vm.ozelNot
    ? `<p><strong>3.4. Özel Şartlar ve Tarafların Ek Mutabakatı:</strong> ${escapeHtml(vm.ozelNot)}</p>`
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
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #cbd5e1;">
          <p style="margin:0 0 2px 0;"><strong>MİRASÇI ${p1.index}: ${escapeHtml(p1.adSoyad)}</strong></p>
          <p style="margin:0 0 4px 0;font-size:9pt;color:#334155;">${escapeHtml(p1.temsilOzet)}</p>
          <p style="margin:0 0 18px 0;font-size:9.5pt;color:#475569;">T.C. Kimlik No: ${escapeHtml(p1.tcKimlik)} · Pay: ${escapeHtml(p1.hisseOrani)}</p>
          <p style="margin:0;font-size:9.5pt;">İmza: ..............................................</p>
        </td>
        <td style="width:50%;vertical-align:top;padding:12px 14px;border:1px solid #cbd5e1;">
          ${
            p2
              ? `<p style="margin:0 0 2px 0;"><strong>MİRASÇI ${p2.index}: ${escapeHtml(p2.adSoyad)}</strong></p>
                 <p style="margin:0 0 4px 0;font-size:9pt;color:#334155;">${escapeHtml(p2.temsilOzet)}</p>
                 <p style="margin:0 0 18px 0;font-size:9.5pt;color:#475569;">T.C. Kimlik No: ${escapeHtml(p2.tcKimlik)} · Pay: ${escapeHtml(p2.hisseOrani)}</p>
                 <p style="margin:0;font-size:9.5pt;">İmza: ..............................................</p>`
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
  @page { size: A4; margin: 2cm 1.8cm; }
  body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; line-height: 1.5; color: #0f172a; }
  h1 { text-align: center; font-size: 14.5pt; margin: 0 0 4px 0; letter-spacing: 0.4px; }
  .subtitle { text-align: center; font-size: 9.5pt; color: #475569; margin: 0 0 14px 0; }
  .meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10pt; }
  .meta td { padding: 4px 8px; border: 1px solid #cbd5e1; }
  h2 { font-size: 11.5pt; margin: 16px 0 6px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  p { margin: 6px 0; text-align: justify; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px 0; font-size: 9.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background-color: #f1f5f9; font-weight: bold; }
</style>
</head>
<body>
  <h1>${escapeHtml(vm.title)}</h1>
  <div class="subtitle">${escapeHtml(vm.subtitle)}</div>

  <table class="meta">
    <tr>
      <td style="width:30%;"><strong>Düzenleme Şekli</strong></td>
      <td>${escapeHtml(vm.sozlesmeSekliLabel)}</td>
    </tr>
    <tr>
      <td><strong>Düzenleyen Noterlik</strong></td>
      <td>${escapeHtml(vm.noterlikStr)}</td>
    </tr>
    <tr>
      <td><strong>Taksim Kapsamı</strong></td>
      <td>${escapeHtml(vm.kapsamLabel)}</td>
    </tr>
    <tr>
      <td><strong>Düzenleme Yeri ve Tarihi</strong></td>
      <td>${escapeHtml(vm.duzenlemeYeriStr)} — ${escapeHtml(vm.duzenlemeTarihiStr)}</td>
    </tr>
    <tr>
      <td><strong>Toplam Tereke / İvaz</strong></td>
      <td>Taşınmaz Değeri: ${escapeHtml(vm.totalPortfolioStr)} · Toplam İvaz: ${escapeHtml(vm.totalIvazStr)}</td>
    </tr>
  </table>

  <h2>MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ</h2>
  <p><strong>1.1. Mirasbırakan (Muris):</strong> ${escapeHtml(vm.vefatTarihiStr)} tarihinde vefat eden, son yerleşim yeri ${escapeHtml(vm.sonYerlesimStr)} olan muris <strong>${escapeHtml(vm.murisAdSoyad)}</strong>${vm.murisKimlikDetay ? ` (${escapeHtml(vm.murisKimlikDetay)})` : ''} hakkında tanzim edilen ${escapeHtml(vm.verasetBilgisiStr)} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:</p>
  <p><strong>1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):</strong></p>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        <th>Adı Soyadı / Temsil</th>
        <th>T.C. Kimlik No</th>
        <th>Tebligat Adresi / IBAN</th>
        <th style="text-align:center;">Pay</th>
        <th style="text-align:right;">Hak Edişi</th>
      </tr>
    </thead>
    <tbody>
      ${partyRowsHtml}
    </tbody>
  </table>

  <h2>MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI</h2>
  <p><strong>2.1.</strong> İşbu sözleşmenin konusu; muris ${escapeHtml(vm.murisAdSoyad)}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, 4721 sayılı Türk Medeni Kanunu’nun 676. maddesi uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.</p>
  <p><strong>2.2. Kapsam:</strong> ${escapeHtml(vm.kapsamClause)}</p>

  <h2>MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI</h2>
  <p><strong>3.1. Taşınmazların Özgülenme (Tahsis) Planı:</strong> Taraflar, aşağıda ada, parsel, yüzölçümü ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:</p>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">Sıra</th>
        <th>Ada / Parsel &amp; Konum</th>
        <th>Nitelik</th>
        <th style="text-align:right;">Alan</th>
        <th style="text-align:right;">Taksim Değeri</th>
        <th>Tescil Biçimi ve İktisap Eden(ler)</th>
      </tr>
    </thead>
    <tbody>
      ${parcelRowsHtml}
    </tbody>
  </table>
  <p><strong>3.2. Nakit Denkleştirme (İvaz) Ödeme Planı:</strong> Değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, ${escapeHtml(vm.ivazOdemeVadesiStr)} alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:</p>
  ${ivazHtml}
  ${cashOnlyHtml}
  ${specialNoteHtml}

  <h2>MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ, TAPU TESCİLİ VE İFA YÜKÜMLÜLÜĞÜ</h2>
  <p><strong>4.1.</strong> İşbu noter onaylı sözleşmenin bütün mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Tapu Sicil Tüzüğü’nün 20/b maddesi gereğince sözleşme, iktisap eden mirasçı(lar) adına ilgili Tapu Müdürlüklerinde doğrudan tescil talebine esas teşkil eder; gerekli görülmesi halinde tüm taraflar tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini kabul ve taahhüt ederler.</p>
  <p><strong>4.2.</strong> Taraflar, sözleşmede kendilerine tahsis edilmeyen taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını taahhüt eder. Mirasçılardan birinin sözleşme gereğince tapu devir veya tescil yükümlülüğünü yerine getirmekten kaçınması halinde, diğer mirasçı(lar) işbu noter onaylı sözleşmeye dayanarak Tapu İptali ve Tescil Davası açma ve cebri icra yoluyla tescil talep etme hakkına sahiptir.</p>

  <h2>MADDE 5: ÖZGÜR İRADE, DEĞER KABULÜ, SAKLI PAY VE İBRA BEYANI</h2>
  <p>Taraflar, taksime konu taşınmazların rayiç değerlerini ve yüzölçümlerini bilerek ve inceleyerek işbu paylaşım planına serbest iradeleriyle rıza gösterdiklerini; sözleşmenin kurulmasında herhangi bir hata, hile, korkutma (irade fesadı) veya aşırı yararlanma (gabin) bulunmadığını, saklı pay kurallarına ve mirasta denkleştirme esaslarına aykırılık iddiasında bulunmayacaklarını kabul ederler. ${escapeHtml(ibraSentence)}</p>

  <h2>MADDE 6: ZİLYETLİK TESLİMİ, VERGİ, TAPU HARÇLARI VE NOTER GİDERLERİ</h2>
  <p><strong>6.1. Zilyetlik ve Kullanım Teslimi:</strong> ${escapeHtml(vm.teslimClause)}</p>
  <p><strong>6.2. Vergi ve Masraflar:</strong> Veraset ve İntikal Vergisi yönünden murisin terekesine ilişkin yasal yükümlülükler miras payları oranında yerine getirilir. ${escapeHtml(vm.masrafClause)}</p>

  <h2>MADDE 7: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME</h2>
  <p>Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli mahkemeler ile murisin son yerleşim yeri (${escapeHtml(vm.sonYerlesimStr)}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.</p>

  <h2>MADDE 8: NOTER ONAYI, YÜRÜRLÜK VE İMZA BLOĞU</h2>
  <p><strong>8.1.</strong> ${escapeHtml(vm.sozlesmeSekliClause)}</p>
  <p><strong>8.2.</strong> Toplam 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra ${escapeHtml(vm.duzenlemeTarihiStr)} tarihinde ${escapeHtml(vm.duzenlemeYeriStr)} mahallinde, ${escapeHtml(vm.noterlikStr)} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.</p>

  <table style="margin-top:16px;">
    <tbody>
      ${signatureRowsHtml.join('')}
    </tbody>
  </table>

  <table style="margin-top:14px;">
    <tbody>
      <tr>
        <th colspan="2" style="text-align:center;">NOTERLİK ONAY VE İMZA TASDİK ŞERHİ</th>
      </tr>
      <tr>
        <td style="width:55%;"><strong>Düzenleyen Noterlik:</strong> ${escapeHtml(vm.noterlikStr)}<br/><strong>Yevmiye No / Tarih:</strong> ..................... / ${escapeHtml(vm.duzenlemeTarihiStr)}</td>
        <td style="width:45%;height:56px;"><strong>Noter İmza ve Mührü:</strong></td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}
