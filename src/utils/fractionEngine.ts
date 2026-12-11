import Fraction from 'fraction.js';
import { Heir, HeirBranch, Parcel } from '../types';

/**
 * Safely parse fraction string or number to Fraction object
 */
export function parseFraction(val: string | number): Fraction {
  try {
    if (!val) return new Fraction(0);
    if (typeof val === 'number') return new Fraction(val);
    const cleaned = val.toString().trim();
    if (!cleaned) return new Fraction(0);
    return new Fraction(cleaned);
  } catch {
    return new Fraction(0);
  }
}

/**
 * Validates total heir fractions sum up to 1/1
 */
export function calculateTotalShares(heirs: Heir[]): {
  totalFraction: Fraction;
  totalString: string;
  isComplete: boolean;
  differenceFraction: Fraction;
  percentage: number;
} {
  let sum = new Fraction(0);
  for (const heir of heirs) {
    if (heir.hisseOrani) {
      sum = sum.add(parseFraction(heir.hisseOrani));
    }
  }

  const one = new Fraction(1);
  const diff = one.sub(sum);
  const isComplete = sum.equals(one);
  const percentage = sum.valueOf() * 100;

  return {
    totalFraction: sum,
    totalString: sum.toFraction(true),
    isComplete,
    differenceFraction: diff,
    percentage: Math.round(percentage * 1000) / 1000,
  };
}

/**
 * Calculates each heir's exact monetary and m² entitlement from total portfolio
 */
export function computeHeirEntitlements(
  heirs: Heir[],
  parcels: Parcel[]
): {
  totalPortfolioTL: number;
  totalPortfolioM2: number;
  updatedHeirs: Heir[];
} {
  const totalPortfolioTL = parcels.reduce(
    (acc, p) => acc + (Number(p.toplamDegerTL) || 0),
    0
  );
  const totalPortfolioM2 = parcels.reduce(
    (acc, p) => acc + (Number(p.alanM2) || 0),
    0
  );

  const updatedHeirs = heirs.map((heir) => {
    const frac = parseFraction(heir.hisseOrani);
    // Multiply precisely using fraction.js
    const hakEdilenTL = Math.round(frac.mul(totalPortfolioTL).valueOf() * 100) / 100;
    const hakEdilenM2 = Math.round(frac.mul(totalPortfolioM2).valueOf() * 100) / 100;

    return {
      ...heir,
      hakEdilenTL,
      hakEdilenM2,
    };
  });

  return {
    totalPortfolioTL,
    totalPortfolioM2,
    updatedHeirs,
  };
}

/**
 * Format currency in Turkish Lira format
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

/**
 * Format m² area
 */
export function formatArea(areaM2: number): string {
  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 2,
  }).format(areaM2 || 0) + ' m²';
}

/**
 * Calculates net global portfolio share from parent branch root share and heir's relative local share.
 * Example: branchRoot = "1/3", relativeShare = "1/2" -> returns "1/6"
 */
export function calculateNetShareFromRelative(
  branchRootFraction: string,
  relativeShareFraction: string
): string {
  const root = parseFraction(branchRootFraction);
  const rel = parseFraction(relativeShareFraction);
  const net = root.mul(rel);
  return net.toFraction(true);
}

/**
 * Calculates heir's relative share in their parent branch from net global share and branch root share.
 * Example: netShare = "1/6", branchRoot = "1/3" -> returns "1/2"
 */
export function calculateRelativeShareFromNet(
  netFraction: string,
  branchRootFraction: string
): string {
  const net = parseFraction(netFraction);
  const root = parseFraction(branchRootFraction);
  if (root.valueOf() === 0) return '0';
  const rel = net.div(root);
  return rel.toFraction(true);
}

/**
 * Calculates the internal share sum of all heirs in a branch.
 * For instance, in a 1/3 branch, if two heirs have 1/2 and 1/2 relative shares, internal sum is 1/1 (100%).
 */
export function calculateBranchInternalShares(
  heirsInBranch: Heir[],
  branchRootFraction: string
): {
  totalInternalFraction: Fraction;
  totalInternalString: string;
  isComplete: boolean;
  percentage: number;
} {
  let sum = new Fraction(0);
  const rootFrac = parseFraction(branchRootFraction);

  for (const h of heirsInBranch) {
    if (h.kolIciPayOrani) {
      sum = sum.add(parseFraction(h.kolIciPayOrani));
    } else if (h.hisseOrani && rootFrac.valueOf() > 0) {
      const derived = parseFraction(h.hisseOrani).div(rootFrac);
      sum = sum.add(derived);
    }
  }

  const one = new Fraction(1);
  return {
    totalInternalFraction: sum,
    totalInternalString: sum.toFraction(true),
    isComplete: sum.equals(one),
    percentage: Math.round(sum.valueOf() * 10000) / 100,
  };
}

/**
 * Checks whether all branches currently hold equal 1/N shares summing to 1.
 */
export function areBranchesEquallySplit(branches: HeirBranch[]): boolean {
  if (branches.length === 0) return false;
  const expected = new Fraction(1, branches.length);
  return branches.every((b) => parseFraction(b.kokHisseOrani).equals(expected));
}

/**
 * Redistributes all branches equally (1/N each).
 */
export function redistributeBranchesEqually(branches: HeirBranch[]): HeirBranch[] {
  if (branches.length === 0) return [];
  const equalShare = new Fraction(1, branches.length).toFraction(true);
  return branches.map((b) => ({
    ...b,
    kokHisseOrani: equalShare,
  }));
}

/**
 * Checks whether all sub-heirs (3.+ Kuşak) in a branch currently hold equal 1/K internal shares summing to 1.
 */
export function areSubHeirsEquallySplit(subHeirs: Heir[]): boolean {
  if (subHeirs.length === 0) return true;
  const expected = new Fraction(1, subHeirs.length);
  return subHeirs.every((h) => parseFraction(h.kolIciPayOrani || '0').equals(expected));
}

/**
 * Automatically synchronizes 2. Kuşak branches with terminal heirs:
 * - Any branch WITHOUT 3.+ Kuşak sub-heirs automatically produces a live 2. Kuşak heir (1/1 of branch share).
 * - Any branch WITH 3.+ Kuşak sub-heirs replaces any placeholder 2. Kuşak heir with those sub-heirs and cascades root shares.
 * - Recomputes hakEdilenTL and hakEdilenM2 for all heirs.
 */
export function syncBranchesAndHeirs(
  branches: HeirBranch[],
  currentHeirs: Heir[],
  parcels: Parcel[],
  previousBranches?: HeirBranch[]
): Heir[] {
  if (!branches || branches.length === 0) {
    return computeHeirEntitlements(currentHeirs, parcels).updatedHeirs;
  }

  const synced: Heir[] = [];

  for (const branch of branches) {
    const branchHeirs = currentHeirs.filter((h) => h.kokMurisKolId === branch.id);
    const subHeirs = branchHeirs.filter((h) => h.kusak >= 3);

    if (subHeirs.length > 0) {
      // Branch has 3.+ Kuşak heirs -> cascade branch root share into each sub-heir
      for (const h of subHeirs) {
        const netShare = h.kolIciPayOrani
          ? calculateNetShareFromRelative(branch.kokHisseOrani, h.kolIciPayOrani)
          : h.hisseOrani;
        const relShare =
          h.kolIciPayOrani || calculateRelativeShareFromNet(netShare, branch.kokHisseOrani);
        synced.push({
          ...h,
          kolIciPayOrani: relShare,
          hisseOrani: netShare,
        });
      }
    } else {
      // Branch stops at 2. Kuşak -> branch itself is automatically an active 2. Kuşak heir
      const existingDirect = branchHeirs.find((h) => h.kusak === 2);
      const prevBr = previousBranches?.find((pb) => pb.id === branch.id);

      let syncedName = branch.adSoyad;
      if (existingDirect) {
        if (prevBr) {
          // If branch name was changed in branch modal, reflect it; if heir name was edited independently, preserve unless branch changed
          const branchRenamed = prevBr.adSoyad.trim() !== branch.adSoyad.trim();
          syncedName = branchRenamed ? branch.adSoyad : existingDirect.adSoyad || branch.adSoyad;
        } else {
          syncedName = existingDirect.adSoyad || branch.adSoyad;
        }
      }

      synced.push({
        id: existingDirect?.id || `h_${branch.id}`,
        adSoyad: syncedName,
        tcKimlik: existingDirect?.tcKimlik || '',
        telefon: existingDirect?.telefon || '',
        adres: existingDirect?.adres || '',
        iban: existingDirect?.iban,
        temsilTuru: existingDirect?.temsilTuru,
        temsilciBilgisi: existingDirect?.temsilciBilgisi,
        kusak: 2,
        kokMurisKolId: branch.id,
        kolIciPayOrani: '1/1',
        hisseOrani: branch.kokHisseOrani,
        vekilMi: existingDirect?.vekilMi,
        sadeceNakitIstiyor: existingDirect?.sadeceNakitIstiyor ?? false,
        notlar: existingDirect?.notlar,
      });
    }
  }

  return computeHeirEntitlements(synced, parcels).updatedHeirs;
}
