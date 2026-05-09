import type {
  BuildEstimateAllowanceRecord,
  BuildEstimateAlternateRecord,
  BuildEstimateGroupingMode,
  BuildEstimateLineItemRecord,
  BuildEstimateMarkupType,
  BuildEstimateRecord,
  BuildEstimateScopeGroupRecord,
  BuildEstimateTemplateRecord,
  BuildEstimateVersionRecord,
  BuildMarkupProfileRecord,
  BuildVendorQuoteLineRecord,
  BuildVendorQuoteRecord,
} from './backendTypes'
import { LOCAL_WORKSPACE_ID } from './mockWorkspaceDraft'

function stamp(date: string, user = 'Maya Chen') {
  return {
    createdAt: date,
    updatedAt: date,
    createdBy: user,
    updatedBy: user,
  }
}

function toSellValue(
  internalTotal: number,
  markupType: BuildEstimateMarkupType,
  markupValue: number,
) {
  if (markupType === 'fixed') {
    return internalTotal + markupValue
  }

  return internalTotal * (1 + markupValue / 100)
}

function line(params: {
  id: string
  groupId: string
  name: string
  description: string
  quantity: number
  unit: string
  laborHours?: number
  laborRate?: number
  laborCost?: number
  materialCost?: number
  equipmentCost?: number
  subcontractCost?: number
  otherCost?: number
  markupType?: BuildEstimateMarkupType
  markupValue?: number
  customerVisible?: boolean
  optionalFlag?: boolean
  alternateFlag?: boolean
  notes?: string
  code?: string
  itemType?: BuildEstimateLineItemRecord['itemType']
  markupProfileId?: string
  vendorQuoteId?: string
  vendorQuoteLineId?: string
  date?: string
}): BuildEstimateLineItemRecord {
  const laborCost = params.laborCost ?? (params.laborHours ?? 0) * (params.laborRate ?? 0)
  const materialCost = params.materialCost ?? 0
  const equipmentCost = params.equipmentCost ?? 0
  const subcontractCost = params.subcontractCost ?? 0
  const otherCost = params.otherCost ?? 0
  const internalTotal =
    laborCost + materialCost + equipmentCost + subcontractCost + otherCost
  const markupType = params.markupType ?? 'percentage'
  const markupValue = params.markupValue ?? 0
  const sellValue = toSellValue(internalTotal, markupType, markupValue)
  const date = params.date ?? '2026-03-24'

  return {
    id: params.id,
    estimateScopeGroupId: params.groupId,
    itemType: params.itemType ?? 'standard',
    code: params.code,
    name: params.name,
    description: params.description,
    quantity: params.quantity,
    unit: params.unit,
    laborHours: params.laborHours ?? null,
    laborRate: params.laborRate ?? null,
    laborCost,
    materialCost,
    equipmentCost,
    subcontractCost,
    otherCost,
    markupType,
    markupValue,
    markupProfileId: params.markupProfileId ?? null,
    internalTotal,
    customerTotal: sellValue,
    sellValue,
    customerVisible: params.customerVisible ?? true,
    optionalFlag: params.optionalFlag ?? false,
    alternateFlag: params.alternateFlag ?? false,
    sortOrder: 0,
    notes: params.notes ?? '',
    vendorQuoteId: params.vendorQuoteId ?? null,
    vendorQuoteLineId: params.vendorQuoteLineId ?? null,
    ...stamp(date),
  }
}

function group(params: {
  id: string
  versionId: string
  name: string
  category: string
  groupingMode: BuildEstimateGroupingMode
  rollupBehavior?: BuildEstimateScopeGroupRecord['rollupBehavior']
  customerVisible?: boolean
  internalNotes?: string
  lines: BuildEstimateLineItemRecord[]
  date?: string
}): BuildEstimateScopeGroupRecord {
  const date = params.date ?? '2026-03-24'

  return {
    id: params.id,
    estimateVersionId: params.versionId,
    name: params.name,
    category: params.category,
    groupingMode: params.groupingMode,
    sortOrder: 0,
    internalNotes: params.internalNotes ?? '',
    customerVisible: params.customerVisible ?? true,
    rollupBehavior: params.rollupBehavior ?? 'line-detail',
    lineItems: params.lines.map((entry, index) => ({
      ...entry,
      sortOrder: index + 1,
    })),
    ...stamp(date),
  }
}

function allowance(
  estimateVersionId: string,
  id: string,
  label: string,
  amount: number,
  description: string,
  customerVisible = true,
): BuildEstimateAllowanceRecord {
  return {
    id,
    estimateVersionId,
    label,
    amount,
    description,
    customerVisible,
    ...stamp('2026-03-24'),
  }
}

function alternate(
  estimateVersionId: string,
  id: string,
  label: string,
  amount: number,
  description: string,
  acceptedState: BuildEstimateAlternateRecord['acceptedState'],
  customerVisible = true,
): BuildEstimateAlternateRecord {
  return {
    id,
    estimateVersionId,
    label,
    amount,
    description,
    acceptedState,
    customerVisible,
    ...stamp('2026-03-24'),
  }
}

function buildVersion(
  params: Omit<
    BuildEstimateVersionRecord,
    | 'totalsSnapshot'
    | 'scopeGroups'
    | 'allowances'
    | 'alternates'
    | 'assumptions'
    | 'exclusions'
    | 'createdAt'
    | 'updatedAt'
    | 'createdBy'
    | 'updatedBy'
  > & {
    scopeGroups: BuildEstimateScopeGroupRecord[]
    allowances?: BuildEstimateAllowanceRecord[]
    alternates?: BuildEstimateAlternateRecord[]
    assumptions?: string[]
    exclusions?: string[]
  },
): BuildEstimateVersionRecord {
  const allowances = params.allowances ?? []
  const alternates = params.alternates ?? []
  const lines = params.scopeGroups.flatMap((entry) => entry.lineItems)
  const laborTotal = lines.reduce((total, lineItem) => total + lineItem.laborCost, 0)
  const materialTotal = lines.reduce((total, lineItem) => total + lineItem.materialCost, 0)
  const equipmentTotal = lines.reduce((total, lineItem) => total + lineItem.equipmentCost, 0)
  const subcontractTotal = lines.reduce((total, lineItem) => total + lineItem.subcontractCost, 0)
  const otherTotal = lines.reduce((total, lineItem) => total + lineItem.otherCost, 0)
  const lineInternalTotal = lines.reduce((total, lineItem) => total + lineItem.internalTotal, 0)
  const lineSellTotal = lines.reduce((total, lineItem) => total + lineItem.sellValue, 0)
  const allowanceTotal = allowances.reduce((total, entry) => total + entry.amount, 0)
  const alternateTotal = alternates
    .filter((entry) => entry.acceptedState !== 'not-selected')
    .reduce((total, entry) => total + entry.amount, 0)
  const internalCostTotal = lineInternalTotal + allowanceTotal
  const sellTotal = lineSellTotal + allowanceTotal
  const grossProfit = sellTotal - internalCostTotal
  const grossMargin = sellTotal > 0 ? grossProfit / sellTotal : 0

  return {
    ...params,
    totalsSnapshot: {
      internalCostTotal,
      sellTotal,
      grossProfit,
      grossMargin,
      laborTotal,
      materialTotal,
      equipmentTotal,
      subcontractTotal,
      otherTotal,
      allowanceTotal,
      alternateTotal,
    },
    scopeGroups: params.scopeGroups,
    allowances,
    alternates,
    assumptions: (params.assumptions ?? []).map((text, index) => ({
      id: `${params.id}-assumption-${index + 1}`,
      estimateVersionId: params.id,
      text,
      customerVisible: true,
      sortOrder: index + 1,
      ...stamp(params.pricingDate),
    })),
    exclusions: (params.exclusions ?? []).map((text, index) => ({
      id: `${params.id}-exclusion-${index + 1}`,
      estimateVersionId: params.id,
      text,
      customerVisible: true,
      sortOrder: index + 1,
      ...stamp(params.pricingDate),
    })),
    ...stamp(params.pricingDate),
  }
}

export const mockMarkupProfiles: BuildMarkupProfileRecord[] = [
  {
    id: 'markup-standard-remodel',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Standard Remodel Margin',
    markupType: 'percentage',
    markupValue: 22,
    appliesTo: 'estimate',
    defaultForEstimates: true,
    defaultForQuotes: false,
    ...stamp('2026-03-10'),
  },
  {
    id: 'markup-trade-package',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Trade Package Carry',
    markupType: 'percentage',
    markupValue: 15,
    appliesTo: 'line-item',
    defaultForEstimates: false,
    defaultForQuotes: true,
    ...stamp('2026-03-10'),
  },
  {
    id: 'markup-flip-contingency',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Flip Rehab Cushion',
    markupType: 'percentage',
    markupValue: 8,
    appliesTo: 'estimate',
    defaultForEstimates: false,
    defaultForQuotes: false,
    ...stamp('2026-03-10'),
  },
]

function quoteLine(
  vendorQuoteId: string,
  id: string,
  description: string,
  quantity: number,
  unit: string,
  unitCost: number,
  category: string,
  location: string,
): BuildVendorQuoteLineRecord {
  return {
    id,
    vendorQuoteId,
    itemCode: id.toUpperCase(),
    description,
    quantity,
    unit,
    unitCost,
    extendedCost: quantity * unitCost,
    category,
    location,
    notes: '',
    ...stamp('2026-03-19'),
  }
}

export const mapleCabinetQuoteId = 'quote-maple-cabinet-package'
export const mapleElectricalQuoteId = 'quote-maple-electrical-finish'
export const riverFlooringQuoteId = 'quote-river-flooring-package'
export const franklinStorefrontQuoteId = 'quote-franklin-storefront-package'

const mapleCabinetQuoteLines = [
  quoteLine(
    mapleCabinetQuoteId,
    'mcq-line-1',
    'Kitchen cabinet package',
    1,
    'package',
    18400,
    'Cabinets',
    'Kitchen',
  ),
  quoteLine(
    mapleCabinetQuoteId,
    'mcq-line-2',
    'Finish trim and install hardware',
    1,
    'package',
    4200,
    'Finish carpentry',
    'Kitchen',
  ),
]

const mapleElectricalQuoteLines = [
  quoteLine(
    mapleElectricalQuoteId,
    'meq-line-1',
    'Fixture rough + trim labor',
    1,
    'allowance',
    6800,
    'Electrical',
    'Whole house',
  ),
  quoteLine(
    mapleElectricalQuoteId,
    'meq-line-2',
    'Lighting and controls package',
    1,
    'package',
    5400,
    'Electrical',
    'Whole house',
  ),
]

const riverFlooringQuoteLines = [
  quoteLine(
    riverFlooringQuoteId,
    'rfq-line-1',
    'LVP material package',
    1400,
    'sq ft',
    4.5,
    'Flooring',
    'Unit turn',
  ),
  quoteLine(
    riverFlooringQuoteId,
    'rfq-line-2',
    'Appliance allowance set',
    1,
    'allowance',
    7200,
    'Appliances',
    'Kitchen',
  ),
]

const franklinStorefrontQuoteLines = [
  quoteLine(
    franklinStorefrontQuoteId,
    'fsq-line-1',
    'Storefront glazing package',
    1,
    'package',
    26200,
    'Doors / Windows',
    'Front elevation',
  ),
  quoteLine(
    franklinStorefrontQuoteId,
    'fsq-line-2',
    'Paint and signage prep',
    1,
    'package',
    8400,
    'Finishes',
    'Interior / exterior',
  ),
]

export const mockVendorQuoteRecords: BuildVendorQuoteRecord[] = [
  {
    id: mapleCabinetQuoteId,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: 'maple-street-renovation',
    projectName: 'Maple Street Whole-Home Renovation',
    vendorId: 'hudson-millwork',
    vendorName: 'Hudson Millwork',
    documentType: 'Quote',
    quoteNumber: 'HM-24077',
    quoteDate: '2026-03-18',
    expirationDate: '2026-04-14',
    subtotal: 22600,
    tax: 1808,
    total: 24408,
    lineItemCount: mapleCabinetQuoteLines.length,
    sourceFile: 'hudson-millwork-kitchen-package.pdf',
    extractedLineItemsJson: JSON.stringify(mapleCabinetQuoteLines),
    notes: 'Cabinet lead time still depends on signed owner selections.',
    linkedEstimateId: 'estimate-maple-renovation',
    linkedEstimateVersionId: 'estimate-maple-renovation-v2',
    convertedToExpenseAt: null,
    linkedExpenseId: null,
    lines: mapleCabinetQuoteLines,
    ...stamp('2026-03-18'),
  },
  {
    id: mapleElectricalQuoteId,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: 'maple-street-renovation',
    projectName: 'Maple Street Whole-Home Renovation',
    vendorId: 'bright-circuit-electric',
    vendorName: 'Bright Circuit Electric',
    documentType: 'Quote',
    quoteNumber: 'BCE-8911',
    quoteDate: '2026-03-17',
    expirationDate: '2026-04-05',
    subtotal: 12200,
    tax: 0,
    total: 12200,
    lineItemCount: mapleElectricalQuoteLines.length,
    sourceFile: 'bright-circuit-trim-package.pdf',
    extractedLineItemsJson: JSON.stringify(mapleElectricalQuoteLines),
    notes: 'Lighting package is still allowance-sensitive until final owner fixture selections close.',
    linkedEstimateId: 'estimate-maple-renovation',
    linkedEstimateVersionId: 'estimate-maple-renovation-v2',
    convertedToExpenseAt: null,
    linkedExpenseId: null,
    lines: mapleElectricalQuoteLines,
    ...stamp('2026-03-17'),
  },
  {
    id: riverFlooringQuoteId,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: null,
    projectName: null,
    vendorId: 'build-supply-co',
    vendorName: 'Build Supply Co.',
    documentType: 'Quote',
    quoteNumber: 'BSC-7712',
    quoteDate: '2026-03-19',
    expirationDate: '2026-04-02',
    subtotal: 13500,
    tax: 0,
    total: 13500,
    lineItemCount: riverFlooringQuoteLines.length,
    sourceFile: 'river-road-flooring-and-appliances.pdf',
    extractedLineItemsJson: JSON.stringify(riverFlooringQuoteLines),
    notes: 'Internal rehab pricing only. This quote should support budgeting, not expense posting.',
    linkedEstimateId: 'estimate-river-road-rehab',
    linkedEstimateVersionId: 'estimate-river-road-rehab-v1',
    convertedToExpenseAt: null,
    linkedExpenseId: null,
    lines: riverFlooringQuoteLines,
    ...stamp('2026-03-19'),
  },
  {
    id: franklinStorefrontQuoteId,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: null,
    projectName: null,
    vendorId: null,
    vendorName: 'Capital Glass & Storefront',
    documentType: 'Quote',
    quoteNumber: 'CGS-1182',
    quoteDate: '2026-03-15',
    expirationDate: '2026-03-31',
    subtotal: 34600,
    tax: 0,
    total: 34600,
    lineItemCount: franklinStorefrontQuoteLines.length,
    sourceFile: 'franklin-storefront-package.pdf',
    extractedLineItemsJson: JSON.stringify(franklinStorefrontQuoteLines),
    notes: 'Hybrid commercial estimate with quote support held inside planning, not finance.',
    linkedEstimateId: 'estimate-franklin-refresh',
    linkedEstimateVersionId: 'estimate-franklin-refresh-v2',
    convertedToExpenseAt: null,
    linkedExpenseId: null,
    lines: franklinStorefrontQuoteLines,
    ...stamp('2026-03-15'),
  },
]

export const mockEstimateTemplates: BuildEstimateTemplateRecord[] = [
  {
    id: 'template-kitchen-remodel',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Kitchen Remodel Package',
    category: 'Remodel',
    productSurface: 'build',
    reusableLinesJson: 'Demo, framing corrections, cabinets, tops, flooring, finishes',
    reusableGroupJson: 'Demo, rough trades, cabinets, finishes',
    defaultPricingBehavior: 'Detailed phase estimate with owner-facing rollups',
    activeFlag: true,
    ...stamp('2026-03-08'),
  },
  {
    id: 'template-rental-turn',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Rental Turn Package',
    category: 'Rental Turn',
    productSurface: 'build',
    reusableLinesJson: 'Paint, flooring, appliances, cleaning, punch, locksmith',
    reusableGroupJson: 'Living areas, kitchen, bath, exterior, make-ready',
    defaultPricingBehavior: 'Budget-bucket estimate with internal budget output',
    activeFlag: true,
    ...stamp('2026-03-08'),
  },
  {
    id: 'template-storefront-refresh',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Storefront Refresh Package',
    category: 'Light Commercial',
    productSurface: 'build',
    reusableLinesJson: 'Demolition, glazing, storefront framing, paint, signage prep',
    reusableGroupJson: 'Site, storefront package, finishes, general conditions',
    defaultPricingBehavior: 'Division-based estimate with hybrid proposal posture',
    activeFlag: true,
    ...stamp('2026-03-08'),
  },
  {
    id: 'template-handyman-refresh',
    workspaceId: LOCAL_WORKSPACE_ID,
    name: 'Handyman Refresh Package',
    category: 'Handyman',
    productSurface: 'build',
    reusableLinesJson: 'Trip charge, patching, fixture swap, paint touch-up',
    reusableGroupJson: 'Budget bucket quick estimate',
    defaultPricingBehavior: 'Quick estimate with rolled-up proposal output',
    activeFlag: true,
    ...stamp('2026-03-08'),
  },
]

const mapleV1Groups = [
  group({
    id: 'estimate-maple-renovation-v1-demo',
    versionId: 'estimate-maple-renovation-v1',
    name: 'Demolition',
    category: 'Phase',
    groupingMode: 'phase',
    lines: [
      line({
        id: 'estimate-maple-v1-demo-labor',
        groupId: 'estimate-maple-renovation-v1-demo',
        name: 'Selective demo labor',
        description: 'Demo kitchen, bath, and outdated finish areas.',
        quantity: 64,
        unit: 'hours',
        laborHours: 64,
        laborRate: 58,
        markupValue: 22,
        markupProfileId: 'markup-standard-remodel',
      }),
      line({
        id: 'estimate-maple-v1-demo-disposal',
        groupId: 'estimate-maple-renovation-v1-demo',
        name: 'Dumpster and disposal',
        description: 'One pull plus debris hauling.',
        quantity: 1,
        unit: 'allowance',
        otherCost: 1850,
        markupValue: 15,
        markupProfileId: 'markup-trade-package',
      }),
    ],
  }),
  group({
    id: 'estimate-maple-renovation-v1-cabinets',
    versionId: 'estimate-maple-renovation-v1',
    name: 'Kitchen Cabinets',
    category: 'Area',
    groupingMode: 'area',
    rollupBehavior: 'rolled-up',
    lines: [
      line({
        id: 'estimate-maple-v1-cabinet-package',
        groupId: 'estimate-maple-renovation-v1-cabinets',
        name: 'Cabinet vendor package',
        description: 'Initial cabinet package before owner finish revisions.',
        quantity: 1,
        unit: 'package',
        materialCost: 22600,
        markupValue: 18,
        markupProfileId: 'markup-standard-remodel',
        vendorQuoteId: mapleCabinetQuoteId,
        vendorQuoteLineId: 'mcq-line-1',
      }),
    ],
  }),
]

const mapleV2Groups = [
  group({
    id: 'estimate-maple-renovation-v2-demo',
    versionId: 'estimate-maple-renovation-v2',
    name: 'Demolition',
    category: 'Phase',
    groupingMode: 'phase',
    lines: [
      line({
        id: 'estimate-maple-v2-demo-labor',
        groupId: 'estimate-maple-renovation-v2-demo',
        name: 'Selective demo labor',
        description: 'Kitchen, bath, finish tear-out, and protection.',
        quantity: 72,
        unit: 'hours',
        laborHours: 72,
        laborRate: 58,
        markupValue: 22,
        markupProfileId: 'markup-standard-remodel',
      }),
      line({
        id: 'estimate-maple-v2-demo-disposal',
        groupId: 'estimate-maple-renovation-v2-demo',
        name: 'Disposal and dump fees',
        description: 'Two pulls plus material haul-off.',
        quantity: 1,
        unit: 'package',
        otherCost: 2450,
        markupValue: 15,
        markupProfileId: 'markup-trade-package',
      }),
    ],
  }),
  group({
    id: 'estimate-maple-renovation-v2-rough-trades',
    versionId: 'estimate-maple-renovation-v2',
    name: 'Rough Trades',
    category: 'Phase',
    groupingMode: 'phase',
    rollupBehavior: 'rolled-up',
    lines: [
      line({
        id: 'estimate-maple-v2-framing-labor',
        groupId: 'estimate-maple-renovation-v2-rough-trades',
        name: 'Framing corrections and backing',
        description: 'Kitchen beam, bath framing, and prep for rough inspections.',
        quantity: 56,
        unit: 'hours',
        laborHours: 56,
        laborRate: 62,
        markupValue: 22,
        markupProfileId: 'markup-standard-remodel',
      }),
      line({
        id: 'estimate-maple-v2-electrical-package',
        groupId: 'estimate-maple-renovation-v2-rough-trades',
        name: 'Electrical trim and finish package',
        description: 'Quoted fixture, controls, and labor package.',
        quantity: 1,
        unit: 'quote',
        subcontractCost: 12200,
        markupValue: 18,
        markupProfileId: 'markup-standard-remodel',
        vendorQuoteId: mapleElectricalQuoteId,
        vendorQuoteLineId: 'meq-line-1',
      }),
      line({
        id: 'estimate-maple-v2-plumbing-allowance',
        groupId: 'estimate-maple-renovation-v2-rough-trades',
        name: 'Plumbing trim allowance',
        description: 'Fixture tie-ins and trim adjustments.',
        quantity: 1,
        unit: 'allowance',
        subcontractCost: 6400,
        markupValue: 16,
      }),
    ],
  }),
  group({
    id: 'estimate-maple-renovation-v2-finish',
    versionId: 'estimate-maple-renovation-v2',
    name: 'Finish Carpentry + Surfaces',
    category: 'Area',
    groupingMode: 'area',
    lines: [
      line({
        id: 'estimate-maple-v2-cabinet-package',
        groupId: 'estimate-maple-renovation-v2-finish',
        name: 'Cabinet and millwork package',
        description: 'Revised cabinet package including finish trim.',
        quantity: 1,
        unit: 'package',
        materialCost: 24408,
        markupValue: 18,
        markupProfileId: 'markup-standard-remodel',
        vendorQuoteId: mapleCabinetQuoteId,
        vendorQuoteLineId: 'mcq-line-1',
      }),
      line({
        id: 'estimate-maple-v2-flooring',
        groupId: 'estimate-maple-renovation-v2-finish',
        name: 'Flooring material and install',
        description: 'Engineered wood plus stair nosing and underlayment.',
        quantity: 1240,
        unit: 'sq ft',
        materialCost: 14880,
        laborCost: 6200,
        markupValue: 20,
      }),
      line({
        id: 'estimate-maple-v2-paint',
        groupId: 'estimate-maple-renovation-v2-finish',
        name: 'Interior paint refresh',
        description: 'Walls, trim, and final touch-up.',
        quantity: 1,
        unit: 'package',
        subcontractCost: 9650,
        markupValue: 15,
        markupProfileId: 'markup-trade-package',
      }),
    ],
  }),
]

const riverGroups = [
  group({
    id: 'estimate-river-road-rehab-v1-acquisition',
    versionId: 'estimate-river-road-rehab-v1',
    name: 'Acquisition + Carry',
    category: 'Budget Bucket',
    groupingMode: 'budget-bucket',
    rollupBehavior: 'rolled-up',
    lines: [
      line({
        id: 'estimate-river-acquisition',
        groupId: 'estimate-river-road-rehab-v1-acquisition',
        name: 'Purchase and closing posture',
        description: 'Acquisition fees, title, and lender charges.',
        quantity: 1,
        unit: 'budget',
        otherCost: 12950,
        markupType: 'percentage',
        markupValue: 0,
        customerVisible: false,
        notes: 'Internal owner/investor budget only.',
      }),
      line({
        id: 'estimate-river-carry',
        groupId: 'estimate-river-road-rehab-v1-acquisition',
        name: 'Holding cost reserve',
        description: 'Utilities, insurance, lawn, and carry reserve.',
        quantity: 4,
        unit: 'months',
        otherCost: 6800,
        markupType: 'percentage',
        markupValue: 0,
        customerVisible: false,
      }),
    ],
  }),
  group({
    id: 'estimate-river-road-rehab-v1-unit-turn',
    versionId: 'estimate-river-road-rehab-v1',
    name: 'Kitchen + Finish Turn',
    category: 'Area',
    groupingMode: 'area',
    lines: [
      line({
        id: 'estimate-river-flooring',
        groupId: 'estimate-river-road-rehab-v1-unit-turn',
        name: 'LVP flooring package',
        description: 'Quoted flooring materials with install carry.',
        quantity: 1,
        unit: 'quote',
        materialCost: 6300,
        laborCost: 3200,
        markupType: 'percentage',
        markupValue: 0,
        customerVisible: false,
        vendorQuoteId: riverFlooringQuoteId,
        vendorQuoteLineId: 'rfq-line-1',
      }),
      line({
        id: 'estimate-river-appliance-allowance',
        groupId: 'estimate-river-road-rehab-v1-unit-turn',
        name: 'Appliance allowance',
        description: 'Internal allowance for make-ready appliance package.',
        quantity: 1,
        unit: 'allowance',
        materialCost: 7200,
        markupType: 'percentage',
        markupValue: 0,
        customerVisible: false,
        itemType: 'allowance',
        vendorQuoteId: riverFlooringQuoteId,
        vendorQuoteLineId: 'rfq-line-2',
      }),
      line({
        id: 'estimate-river-paint',
        groupId: 'estimate-river-road-rehab-v1-unit-turn',
        name: 'Paint and patch labor',
        description: 'Interior turn scope across living areas and trim.',
        quantity: 68,
        unit: 'hours',
        laborHours: 68,
        laborRate: 52,
        markupType: 'percentage',
        markupValue: 0,
        customerVisible: false,
      }),
    ],
  }),
]

const mapleV1 = buildVersion({
  id: 'estimate-maple-renovation-v1',
  estimateId: 'estimate-maple-renovation',
  versionNumber: 1,
  name: 'Initial owner pricing',
  status: 'superseded',
  pricingDate: '2026-03-11',
  notes: 'Base whole-home pricing before cabinet and trade quote revisions.',
  customerNotes: 'Initial investment range before finish adjustments.',
  internalOnlyNotes: 'Cabinet scope and electrical trim were still provisional.',
  isActiveVersion: false,
  scopeGroups: mapleV1Groups,
  allowances: [
    allowance(
      'estimate-maple-renovation-v1',
      'estimate-maple-v1-appliance-allowance',
      'Appliance allowance',
      7800,
      'Owner-facing appliance placeholder before final selections.',
    ),
  ],
  alternates: [
    alternate(
      'estimate-maple-renovation-v1',
      'estimate-maple-v1-alternate-pantry',
      'Pantry built-in upgrade',
      4400,
      'Optional pantry tower and custom panel package.',
      'not-selected',
    ),
  ],
  assumptions: [
    'Existing framing remains suitable aside from localized kitchen beam work.',
    'Owner selections remain within the stated allowance lanes.',
  ],
  exclusions: [
    'Hidden structural rot beyond opened work areas.',
    'Utility service upgrades beyond visible panel corrections.',
  ],
})

const mapleV2 = buildVersion({
  id: 'estimate-maple-renovation-v2',
  estimateId: 'estimate-maple-renovation',
  versionNumber: 2,
  name: 'Approved baseline',
  status: 'approved',
  pricingDate: '2026-03-23',
  notes: 'Approved revision with current cabinet and electrical quote support.',
  customerNotes: 'Approved owner-facing proposal baseline for the current renovation scope.',
  internalOnlyNotes: 'Use this version as the project-side estimate baseline for later budget and actual comparisons.',
  isActiveVersion: true,
  scopeGroups: mapleV2Groups,
  allowances: [
    allowance(
      'estimate-maple-renovation-v2',
      'estimate-maple-v2-appliance-allowance',
      'Appliance allowance',
      9200,
      'Owner selection allowance for kitchen appliance package.',
    ),
    allowance(
      'estimate-maple-renovation-v2',
      'estimate-maple-v2-lighting-allowance',
      'Decorative lighting allowance',
      4200,
      'Owner lighting fixture allowance kept separate from the electrical base quote.',
    ),
  ],
  alternates: [
    alternate(
      'estimate-maple-renovation-v2',
      'estimate-maple-v2-alternate-pantry',
      'Pantry built-in upgrade',
      5200,
      'Optional pantry tower and upgraded hardware package.',
      'not-selected',
    ),
    alternate(
      'estimate-maple-renovation-v2',
      'estimate-maple-v2-alternate-backsplash',
      'Zellige backsplash upgrade',
      3800,
      'Upgrade path for handmade tile backsplash labor and material.',
      'included',
    ),
  ],
  assumptions: [
    'Owner retains one consolidated finish signoff window before the cabinet release.',
    'Existing HVAC capacity is sufficient for the visible renovation scope.',
  ],
  exclusions: [
    'Asbestos or concealed hazardous material remediation.',
    'Landscape or exterior hardscape restoration beyond the entry path.',
  ],
})

const riverV1 = buildVersion({
  id: 'estimate-river-road-rehab-v1',
  estimateId: 'estimate-river-road-rehab',
  versionNumber: 1,
  name: 'Internal rehab baseline',
  status: 'internal_review',
  pricingDate: '2026-03-24',
  notes: 'Budget-only rehab estimate for acquisition, turn scope, and sale-readiness analysis.',
  customerNotes: '',
  internalOnlyNotes: 'No customer-facing proposal required. This is an investor/internal budget output.',
  isActiveVersion: true,
  scopeGroups: riverGroups,
  allowances: [
    allowance(
      'estimate-river-road-rehab-v1',
      'estimate-river-v1-fixture-allowance',
      'Kitchen fixture allowance',
      4600,
      'Allowance for sink, faucet, and quick-turn fixture refresh.',
      false,
    ),
  ],
  alternates: [
    alternate(
      'estimate-river-road-rehab-v1',
      'estimate-river-v1-bath-upgrade',
      'Hall bath finish upgrade',
      5900,
      'Optional finish bump if resale comp analysis improves.',
      'not-selected',
      false,
    ),
  ],
  assumptions: [
    'Hold period stays within the current four-month disposition target.',
    'Existing roof and major mechanicals remain serviceable for sale prep.',
  ],
  exclusions: [
    'Major foundation or structural settlement repairs.',
    'Broker commissions and final closing costs stay outside the rehab estimate total.',
  ],
})

const franklinV1Groups = [
  group({
    id: 'estimate-franklin-refresh-v1-storefront',
    versionId: 'estimate-franklin-refresh-v1',
    name: 'Storefront Package',
    category: 'Division',
    groupingMode: 'division',
    lines: [
      line({
        id: 'estimate-franklin-v1-storefront',
        groupId: 'estimate-franklin-refresh-v1-storefront',
        name: 'Storefront glazing package',
        description: 'Base storefront package before signage add scope.',
        quantity: 1,
        unit: 'quote',
        subcontractCost: 29600,
        markupValue: 16,
        vendorQuoteId: franklinStorefrontQuoteId,
        vendorQuoteLineId: 'fsq-line-1',
      }),
      line({
        id: 'estimate-franklin-v1-demo',
        groupId: 'estimate-franklin-refresh-v1-storefront',
        name: 'Selective demo and prep',
        description: 'Light storefront demo and substrate prep.',
        quantity: 44,
        unit: 'hours',
        laborHours: 44,
        laborRate: 61,
        markupValue: 20,
      }),
    ],
  }),
]

const franklinV2Groups = [
  group({
    id: 'estimate-franklin-refresh-v2-storefront',
    versionId: 'estimate-franklin-refresh-v2',
    name: 'Storefront + Envelope',
    category: 'Division',
    groupingMode: 'division',
    lines: [
      line({
        id: 'estimate-franklin-v2-storefront',
        groupId: 'estimate-franklin-refresh-v2-storefront',
        name: 'Storefront glazing and framing package',
        description: 'Quoted storefront scope with framing adjustments and coordination.',
        quantity: 1,
        unit: 'quote',
        subcontractCost: 34600,
        markupValue: 16,
        vendorQuoteId: franklinStorefrontQuoteId,
        vendorQuoteLineId: 'fsq-line-1',
      }),
      line({
        id: 'estimate-franklin-v2-temp-protection',
        groupId: 'estimate-franklin-refresh-v2-storefront',
        name: 'Temporary protection and access',
        description: 'General conditions for occupied commercial frontage.',
        quantity: 1,
        unit: 'package',
        otherCost: 4800,
        markupValue: 18,
      }),
    ],
  }),
  group({
    id: 'estimate-franklin-refresh-v2-finishes',
    versionId: 'estimate-franklin-refresh-v2',
    name: 'Finish + Signage Prep',
    category: 'Division',
    groupingMode: 'division',
    rollupBehavior: 'rolled-up',
    lines: [
      line({
        id: 'estimate-franklin-v2-paint',
        groupId: 'estimate-franklin-refresh-v2-finishes',
        name: 'Paint and signage prep',
        description: 'Quoted finish prep, paint, and final coordination.',
        quantity: 1,
        unit: 'quote',
        subcontractCost: 8400,
        markupValue: 15,
        vendorQuoteId: franklinStorefrontQuoteId,
        vendorQuoteLineId: 'fsq-line-2',
      }),
      line({
        id: 'estimate-franklin-v2-lighting',
        groupId: 'estimate-franklin-refresh-v2-finishes',
        name: 'Lighting and storefront power',
        description: 'Hybrid estimate add for lighting relocation and sign power.',
        quantity: 1,
        unit: 'package',
        laborCost: 2200,
        materialCost: 3600,
        markupValue: 20,
      }),
    ],
  }),
]

const willowGroups = [
  group({
    id: 'estimate-willow-handyman-v1-buckets',
    versionId: 'estimate-willow-handyman-v1',
    name: 'Budget Bucket Summary',
    category: 'Budget Bucket',
    groupingMode: 'budget-bucket',
    rollupBehavior: 'summary-only',
    lines: [
      line({
        id: 'estimate-willow-labor',
        groupId: 'estimate-willow-handyman-v1-buckets',
        name: 'Labor',
        description: 'Patch, fixture swap, trim touch-up, and cleanup.',
        quantity: 18,
        unit: 'hours',
        laborHours: 18,
        laborRate: 72,
        markupValue: 28,
        customerVisible: false,
      }),
      line({
        id: 'estimate-willow-materials',
        groupId: 'estimate-willow-handyman-v1-buckets',
        name: 'Materials',
        description: 'Toilet reset kit, vanity light, paint, patch materials.',
        quantity: 1,
        unit: 'bundle',
        materialCost: 1180,
        markupValue: 24,
        customerVisible: false,
      }),
      line({
        id: 'estimate-willow-other',
        groupId: 'estimate-willow-handyman-v1-buckets',
        name: 'Trip and disposal',
        description: 'Trip charge and small disposal carry.',
        quantity: 1,
        unit: 'service',
        otherCost: 340,
        markupValue: 18,
        customerVisible: false,
      }),
    ],
  }),
]

const franklinV1 = buildVersion({
  id: 'estimate-franklin-refresh-v1',
  estimateId: 'estimate-franklin-refresh',
  versionNumber: 1,
  name: 'Base commercial refresh',
  status: 'superseded',
  pricingDate: '2026-03-12',
  notes: 'First commercial refresh pass before storefront quote expansion.',
  customerNotes: 'Base commercial refresh pricing before storefront package revision.',
  internalOnlyNotes: 'Glazing package required a second quote cycle.',
  isActiveVersion: false,
  scopeGroups: franklinV1Groups,
  allowances: [],
  alternates: [],
  assumptions: [
    'Occupied storefront access remains available on the agreed night/weekend schedule.',
  ],
  exclusions: ['Municipal signage permit fees billed separately if required.'],
})

const franklinV2 = buildVersion({
  id: 'estimate-franklin-refresh-v2',
  estimateId: 'estimate-franklin-refresh',
  versionNumber: 2,
  name: 'Sent hybrid proposal',
  status: 'sent',
  pricingDate: '2026-03-21',
  notes: 'Hybrid commercial proposal with storefront quote support and lighting add scope.',
  customerNotes: 'Customer-facing proposal keeps division rollups clean while internal cost detail stays protected.',
  internalOnlyNotes: 'Watch glazing quote expiration and lighting add scope if owner asks for value engineering.',
  isActiveVersion: true,
  scopeGroups: franklinV2Groups,
  allowances: [
    allowance(
      'estimate-franklin-refresh-v2',
      'estimate-franklin-v2-signage-allowance',
      'Signage allowance',
      6800,
      'Allowance for storefront sign face and install coordination.',
    ),
  ],
  alternates: [
    alternate(
      'estimate-franklin-refresh-v2',
      'estimate-franklin-v2-awning',
      'Entry awning package',
      9200,
      'Optional awning package for storefront upgrade path.',
      'not-selected',
    ),
  ],
  assumptions: [
    'Owner-provided sign package final artwork arrives before storefront install.',
    'Night access is available for envelope tie-ins and storefront delivery.',
  ],
  exclusions: ['Fire alarm permit revisions outside current storefront scope.'],
})

const willowV1 = buildVersion({
  id: 'estimate-willow-handyman-v1',
  estimateId: 'estimate-willow-handyman',
  versionNumber: 1,
  name: 'Quick bathroom refresh',
  status: 'draft',
  pricingDate: '2026-03-25',
  notes: 'Quick estimate for owner-builder bath refresh and punch-style repair scope.',
  customerNotes: 'Compact proposal-ready summary without internal cost detail.',
  internalOnlyNotes: 'Keep this in quick estimate mode unless the owner-builder adds tile or plumbing scope.',
  isActiveVersion: true,
  scopeGroups: willowGroups,
  allowances: [],
  alternates: [
    alternate(
      'estimate-willow-handyman-v1',
      'estimate-willow-v1-fan-upgrade',
      'Exhaust fan upgrade',
      520,
      'Optional upgrade for quieter bath fan and vent tie-in.',
      'not-selected',
    ),
  ],
  assumptions: ['Existing bath wiring and vent routing remain usable.'],
  exclusions: ['Hidden mold remediation behind opened wall finishes.'],
})

export const mockEstimateRecords: BuildEstimateRecord[] = [
  {
    id: 'estimate-maple-renovation',
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: 'maple-street-renovation',
    projectName: 'Maple Street Whole-Home Renovation',
    clientId: 'alice-johnson',
    clientName: 'Alice Johnson',
    linkedPreconstructionId: null,
    estimateNumber: 'EST-BLD-24031',
    title: 'Maple Renovation Baseline Estimate',
    status: 'approved',
    estimateStage: 'budget_baseline',
    selectedVersionId: mapleV2.id,
    estimator: 'Maya Chen',
    pricingDate: mapleV2.pricingDate,
    projectType: 'Remodel',
    financialMode: 'Revenue Project',
    estimateMode: 'detailed',
    groupingMode: 'phase',
    ownerType: 'homeowner',
    proposalOutputMode: 'customer-proposal',
    sourceType: 'project',
    templateIds: ['template-kitchen-remodel'],
    vendorQuoteIds: [mapleCabinetQuoteId, mapleElectricalQuoteId],
    versions: [mapleV1, mapleV2],
    ...stamp('2026-03-23'),
  },
  {
    id: 'estimate-river-road-rehab',
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: null,
    projectName: null,
    clientId: 'benson-investments',
    clientName: 'Benson Investments',
    linkedPreconstructionId: 'precon-river-road-rehab',
    estimateNumber: 'EST-BLD-24044',
    title: 'River Road Rehab Budget',
    status: 'internal_review',
    estimateStage: 'pricing',
    selectedVersionId: riverV1.id,
    estimator: 'Maya Chen',
    pricingDate: riverV1.pricingDate,
    projectType: 'Flip',
    financialMode: 'Budget-Only Project',
    estimateMode: 'detailed',
    groupingMode: 'area',
    ownerType: 'investor',
    proposalOutputMode: 'internal-budget',
    sourceType: 'preconstruction',
    templateIds: ['template-rental-turn'],
    vendorQuoteIds: [riverFlooringQuoteId],
    versions: [riverV1],
    ...stamp('2026-03-24'),
  },
  {
    id: 'estimate-franklin-refresh',
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: null,
    projectName: null,
    clientId: null,
    clientName: 'Franklin Market LLC',
    linkedPreconstructionId: 'precon-franklin-storefront-refresh',
    estimateNumber: 'EST-BLD-24052',
    title: 'Franklin Storefront Refresh Estimate',
    status: 'sent',
    estimateStage: 'proposal',
    selectedVersionId: franklinV2.id,
    estimator: 'Maya Chen',
    pricingDate: franklinV2.pricingDate,
    projectType: 'Other',
    financialMode: 'Hybrid Project',
    estimateMode: 'detailed',
    groupingMode: 'division',
    ownerType: 'commercial-owner',
    proposalOutputMode: 'customer-proposal',
    sourceType: 'preconstruction',
    templateIds: ['template-storefront-refresh'],
    vendorQuoteIds: [franklinStorefrontQuoteId],
    versions: [franklinV1, franklinV2],
    ...stamp('2026-03-21'),
  },
  {
    id: 'estimate-willow-handyman',
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: null,
    projectName: null,
    clientId: null,
    clientName: 'Willow Owner-Builder',
    linkedPreconstructionId: 'precon-willow-owner-builder-suite',
    estimateNumber: 'EST-BLD-24061',
    title: 'Willow Bath Refresh Quick Estimate',
    status: 'draft',
    estimateStage: 'planning',
    selectedVersionId: willowV1.id,
    estimator: 'Maya Chen',
    pricingDate: willowV1.pricingDate,
    projectType: 'Handyman',
    financialMode: 'Revenue Project',
    estimateMode: 'quick',
    groupingMode: 'budget-bucket',
    ownerType: 'owner-builder',
    proposalOutputMode: 'customer-proposal',
    sourceType: 'preconstruction',
    templateIds: ['template-handyman-refresh'],
    vendorQuoteIds: [],
    versions: [willowV1],
    ...stamp('2026-03-25'),
  },
]
