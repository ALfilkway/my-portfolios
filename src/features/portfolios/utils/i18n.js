// i18n.js — English/Arabic dictionary for every chart, widget, metric, control,
// and hover-tooltip explanation in MyPortfolios. Arabic is Modern Standard.
//
// Usage:
//   import { makeT, isRTL } from "../utils/i18n";
//   const t = makeT(lang);  t("totalValue")  // -> localized string
// Missing keys fall back to English, then to the key itself.

export const LANGS = ["en", "ar"];

export const DICT = {
  en: {
    // --- header / controls ---
    appTitle: "My Portfolios",
    allPortfolios: "All Portfolios",
    displayCurrency: "Display currency",
    autoRefresh: "Auto-refresh",
    auto: "Auto",
    off: "Off",
    refresh: "Refresh",
    add: "+ Add",
    close: "Close",
    export: "Export",
    import: "Import",
    refreshing: "Refreshing quotes…",
    updated: "Updated",
    notLoaded: "Not yet loaded",
    quoteError: "quote error",
    noLiveQuoteFor: "No live quote for",
    costBasisShown: "Cost-basis values still shown.",
    advancedAnalytics: "Advanced Analytics",
    language: "Language",

    // --- portfolio manager + new controls ---
    manage: "Manage",
    managePortfolios: "Manage Portfolios",
    pmCreate: "Create Portfolio",
    pmEditTitle: "Edit Portfolio",
    pmName: "Name",
    pmNamePlaceholder: "e.g. Boubyan Capital",
    pmBaseCurrency: "Base Currency",
    pmDescription: "Description",
    pmDescriptionPlaceholder: "Optional note",
    pmEdit: "Edit",
    pmDelete: "Delete",
    pmCancel: "Cancel",
    pmSave: "Save",
    pmEmpty: "No portfolios yet. Create your first one.",
    pmConfirmDelete: "Delete portfolio",
    pmDeleteWarn: "All its transactions will be removed.",
    pmNameRequired: "Name is required.",
    hideValues: "Hide values",
    showValues: "Show values",
    exportJson: "Export JSON (Backup)",
    exportExcel: "Export Excel (.xlsx)",
    verifyTicker: "Verify",
    verifyValid: "Valid",
    verifyNotFound: "Not found",
    analystUsOnly: "Analyst consensus is currently available for US equities only.",
    qStrong: "Strong", qGood: "Good", qFair: "Fair", qWeak: "Weak", qPoor: "Poor",
    tipGrade: "Grade {g} · {q} fundamentals — valuation {v}, profitability {p}",
    tip7d: "7-day price trend: {pct}",
    tipDivSafety: "Dividend safety {score}/100 — higher is safer (payout ratio & yield).",
    tipMomentum: "7-day trend {pct}",
    gradeTechnical: "Technical Grade (based on price trend)",
    gradeFundamental: "Fundamental Grade (based on P/E ratio)",
    theme_light: "Light mode", theme_dim: "Dim / Midnight mode", theme_dark: "Dark mode",
    totalPnl: "Total P/L",
    currentPrice: "Current price",
    xlSummary: "Summary",
    xlTransactions: "Transactions",
    xlHoldings: "Current Holdings",
    xlPortfolio: "Portfolio",
    xlBaseCurrency: "Base Currency",
    xlMarketValue: "Market Value",
    xlCostBasis: "Cost Basis",
    xlUnrealized: "Unrealized P&L",
    xlUnrealizedPct: "Unrealized %",
    xlDayChange: "Day Change",
    xlAnnualDividend: "Annual Dividend",
    xlGrandTotal: "TOTAL",
    xlTicker: "Ticker",
    xlName: "Name",
    xlSide: "Side",
    xlDate: "Date",
    xlQty: "Qty",
    xlPrice: "Price",
    xlCurrency: "Currency",
    xlFees: "Fees",
    xlTotal: "Total",
    xlBroker: "Broker",
    xlAvgCost: "Avg Cost",
    xlAssetClass: "Asset Class",
    xlCurrentPct: "Current %",
    xlTargetPct: "Target %",
    xlDriftPct: "Drift %",

    // --- metrics summary ---
    totalValue: "Total Value",
    unrealizedPnl: "Unrealized P&L",
    dailyChange: "Daily Change",
    estAnnualDividends: "Est. Annual Dividends",
    yield: "yield",

    // --- allocation charts ---
    allocByAssetType: "Allocation by Asset Type",
    allocByBroker: "Allocation by Broker / Portfolio",
    assetClassDistribution: "Asset Class Distribution",
    sectorAllocation: "Sector Allocation",
    total: "Total",
    noData: "No data",
    noSectorData: "No sector data",
    loadingSectors: "loading sectors…",

    // --- heatmap ---
    portfolioHeatmap: "Portfolio Heatmap",
    heatmapLegend: "size = weight · color = total P/L",
    noHoldings: "No holdings to display",
    noQuote: "no quote",
    today: "today",

    // --- rebalancing ---
    smartRebalancing: "Smart Rebalancing",
    driftThreshold: "drift threshold",
    onTarget: "On target",
    alert: "alert",
    alerts: "alerts",
    assetTypeCol: "Asset Type",
    currentCol: "Current",
    targetCol: "Target",
    driftCol: "Drift",
    actionCol: "Action",
    hold: "Hold",
    trim: "Trim",
    addAction: "Add",
    targetsSumWarn: "Targets sum to {sum}% — adjust so they total 100% for accurate drift.",

    // --- dividend tracker ---
    dividendIncome: "Dividend Income",
    perYearSuffix: "/yr",
    perMonthApprox: "≈ {amount}/mo",
    noDividendHoldings: "No dividend-paying holdings detected.",

    // --- benchmark ---
    benchmarkComparison: "Benchmark Comparison",
    outperforming: "Outperforming",
    lagging: "Lagging",
    myPortfolio: "My Portfolio",
    benchmarkNote: "Total unrealized return vs. benchmark daily move. Connect historical data for period-matched comparison.",

    // --- income calendar ---
    incomeCalendar: "Income Calendar",
    est12mo: "est. {amount} / 12 mo",
    noProjectedIncome: "No projected dividend income",
    forecastNote: "Forecast based on trailing dividend rate; actual dates may vary.",

    // --- income goal ---
    incomeGoal: "Income Goal & Progress",
    target: "Target",
    perYrUnit: "/yr",
    estAnnualIncome: "estimated annual income",
    targetReached: "Target reached — your holdings cover your annual income goal.",
    remainingToTarget: "{amount} more in annual dividends to reach your target.",

    // --- health score ---
    healthTitle: "How Healthy Is Your Portfolio",
    grade: "Grade",
    effectiveHoldings: "Effective holdings",
    largestPosition: "Largest position",
    largestSector: "Largest sector",
    assetClasses: "Asset classes",
    healthNote: "Score from holding concentration (HHI), largest position & sector weight, and asset-class spread.",

    // --- compare ---
    compareTitle: "How You Compare",
    return: "return",
    compareNote: "Portfolio = total unrealized return. Indices = latest daily move (live proxy).",
    sp500: "S&P 500",
    kuwaitKwse: "Kuwait (KWSE)",

    // --- analyst consensus ---
    analystTitle: "What Do The Analysts Think",
    loading: "loading…",
    fetchingCoverage: "Fetching analyst coverage…",
    noCoverage: "No analyst coverage for current holdings.",
    buy: "Buy",
    holdRating: "Hold",
    sell: "Sell",
    basedOnRatings: "Based on {n} ratings across {h} holdings",
    mean: "mean",
    ratings: "rtgs",
    weightedConsensus: "Value-weighted consensus",
    footBenchAlpha: "Positive alpha — your selection is adding {d}% over SPY's market return (beta).",
    footBenchBeta: "Negative alpha — trailing SPY by {d}%; returns are largely market-driven (beta).",
    footBenchTrack: "Tracking the benchmark closely (Δ {d}%) — performance is mostly beta.",
    footIncomeAchieved: "Achieved — your holdings fully fund the annual income goal.",
    footIncomeMomentum: "Momentum — past the halfway mark toward your {ccy} target ({pct}%).",
    footIncomeFoundational: "Foundational — building your income base ({pct}% of target).",
    footCompareAhead: "Ahead of {name} by {d}% this period — your selection is adding value.",
    footCompareBehind: "Trailing {name} by {d}% — review the laggards dragging returns.",
    footCompareInline: "In line with {name} ({d}%) — broadly tracking the market.",
    footGaugeBuy: "Institutional consensus leans Buy (mean {mean}/5) — accumulation favored.",
    footGaugeHold: "Hold (mean {mean}/5) — analysts suggest maintaining current exposure.",
    footGaugeSell: "Sell-side caution (mean {mean}/5) — consider trimming exposure.",

    // --- strengths/weaknesses ---
    strengthsWeaknesses: "Strengths & Weaknesses",
    strengths: "Strengths",
    risks: "Risks",

    // --- investments table ---
    investments: "Investments",
    searchPlaceholder: "Search ticker or name…",
    all: "All",
    colTicker: "Ticker",
    colName: "Name",
    colBroker: "Broker",
    colType: "Type",
    colQty: "Qty",
    colAvgCost: "Avg Cost",
    colPrice: "Price",
    colValue: "Value",
    colPnl: "P&L",
    actions: "Actions",
    deleteAsset: "Delete",
    increaseQty: "Add one share",
    decreaseQty: "Remove one share",
    estimatedAbbr: "est.",
    marketPriceUnavailable: "Market price unavailable",
    avgCostOverridden: "Manual average cost",
    liveData: "Live data",
    offlineData: "Cost-basis mode",
    livePricesCount: "{n} live prices",
    colGrade: "Grade",
    colTrend: "7D",
    valuation: "Valuation",
    profitability: "Profitability",
    divSafety: "Dividend safety",
    divSafe: "Safe",
    divModerate: "Moderate",
    divRisk: "At risk",
    sentimentTitle: "Analyst Sentiment",
    sentStrongBuy: "Strong Buy",
    sentBuy: "Buy",
    sentHold: "Hold",
    sentSell: "Sell",
    sentStrongSell: "Strong Sell",
    noMatch: "No holdings match the current filters.",

    // --- transaction form ---
    addTransaction: "Add Transaction",
    portfolio: "Portfolio",
    assetType: "Asset Type",
    side: "Side",
    sideBuy: "Buy",
    sideSell: "Sell",
    ticker: "Ticker",
    assetName: "Asset Name",
    autoFilled: "Auto-filled from ticker",
    date: "Date",
    quantity: "Quantity",
    price: "Price",
    currency: "Currency",
    fxToBase: "FX → Base",
    fees: "Fees",
    selectEllipsis: "Select…",
    lookingUp: "Looking up…",
    tickerNotFound: "Ticker not found",
    lookupFailed: "Lookup failed",

    // --- tooltip explanations (the descriptive hover messages) ---
    tipAllocAssetType: "Share of total portfolio value held in this asset class.",
    tipAllocBroker: "Portion of total value custodied at this broker / portfolio.",
    tipAssetClass: "Share of total portfolio value held in this asset class.",
    tipSector: "Your market-sector exposure across all holdings.",
    tipHeatmap: "Box size is the holding's weight; color is total profit/loss (reflects manual cost overrides).",
    tipIncomeCalendar: "Estimated dividend income expected to be paid this month.",
    tipCompare: "Your total unrealized return versus this benchmark's latest move.",
    swWellDiversified: "Well diversified (score {score}/100)",
    swLimitedDiversification: "Limited diversification (score {score}/100)",
    swConcentratedPosition: "Concentrated in one position ({pct}%)",
    swHighSectorConcentration: "High sector concentration in {sector} ({pct}%)",
    swBroadSectorSpread: "Broad sector spread across {n} sectors",
    swStrongYield: "Strong income yield ({pct}%)",
    swHealthyGain: "Healthy unrealized gain (+{pct}%)",
    swDrawdown: "Drawdown on cost basis ({pct}%)",
    swFavorableConsensus: "Favorable analyst consensus ({pct}% buy)",
    swAnalystCaution: "Notable analyst caution ({pct}% sell)",
    swMissingQuotes: "{n} holding(s) missing a live quote",
    swIncomeTargetReached: "Annual income target reached",
    swAddHoldings: "Add holdings to surface portfolio strengths",
    swNoMajorRisks: "No major risks detected at current thresholds",
  },

  ar: {
    // --- header / controls ---
    appTitle: "محافظي الاستثمارية",
    allPortfolios: "كل المحافظ",
    displayCurrency: "عملة العرض",
    autoRefresh: "تحديث تلقائي",
    auto: "تلقائي",
    off: "إيقاف",
    refresh: "تحديث",
    add: "+ إضافة",
    close: "إغلاق",
    export: "تصدير",
    import: "استيراد",
    refreshing: "جارٍ تحديث الأسعار…",
    updated: "آخر تحديث",
    notLoaded: "لم يتم التحميل بعد",
    quoteError: "خطأ في جلب الأسعار",
    noLiveQuoteFor: "لا يوجد سعر مباشر لـ",
    costBasisShown: "يتم عرض قيم التكلفة.",
    advancedAnalytics: "تحليلات متقدمة",
    language: "اللغة",

    // --- portfolio manager + new controls ---
    manage: "إدارة",
    managePortfolios: "إدارة المحافظ",
    pmCreate: "إنشاء محفظة",
    pmEditTitle: "تعديل المحفظة",
    pmName: "الاسم",
    pmNamePlaceholder: "مثال: بوبيان كابيتال",
    pmBaseCurrency: "العملة الأساسية",
    pmDescription: "الوصف",
    pmDescriptionPlaceholder: "ملاحظة اختيارية",
    pmEdit: "تعديل",
    pmDelete: "حذف",
    pmCancel: "إلغاء",
    pmSave: "حفظ",
    pmEmpty: "لا توجد محافظ بعد. أنشئ محفظتك الأولى.",
    pmConfirmDelete: "حذف المحفظة",
    pmDeleteWarn: "سيتم حذف جميع معاملاتها.",
    pmNameRequired: "الاسم مطلوب.",
    hideValues: "إخفاء القيم",
    showValues: "إظهار القيم",
    exportJson: "تصدير JSON (نسخة احتياطية)",
    exportExcel: "تصدير Excel (.xlsx)",
    verifyTicker: "تحقق",
    verifyValid: "صالح",
    verifyNotFound: "غير موجود",
    analystUsOnly: "إجماع المحللين متاح حاليًا للأسهم الأمريكية فقط.",
    qStrong: "قوية", qGood: "جيدة", qFair: "متوسطة", qWeak: "ضعيفة", qPoor: "ضعيفة جدًا",
    tipGrade: "التقييم {g} · أساسيات {q} — التقييم {v}، الربحية {p}",
    tip7d: "اتجاه السعر خلال ٧ أيام: {pct}",
    tipDivSafety: "أمان التوزيعات {score}/100 — كلما زاد كان أأمن (نسبة التوزيع والعائد).",
    tipMomentum: "اتجاه ٧ أيام {pct}",
    gradeTechnical: "تقييم فني (حسب اتجاه السعر)",
    gradeFundamental: "تقييم أساسي (حسب نسبة السعر/الربحية)",
    theme_light: "الوضع الفاتح", theme_dim: "الوضع الليلي", theme_dark: "الوضع الداكن",
    totalPnl: "إجمالي الربح/الخسارة",
    currentPrice: "السعر الحالي",
    xlSummary: "ملخص",
    xlTransactions: "المعاملات",
    xlHoldings: "الأصول الحالية",
    xlPortfolio: "المحفظة",
    xlBaseCurrency: "العملة الأساسية",
    xlMarketValue: "القيمة السوقية",
    xlCostBasis: "التكلفة",
    xlUnrealized: "ربح/خسارة غير محققة",
    xlUnrealizedPct: "النسبة غير المحققة",
    xlDayChange: "تغير اليوم",
    xlAnnualDividend: "التوزيعات السنوية",
    xlGrandTotal: "الإجمالي",
    xlTicker: "الرمز",
    xlName: "الاسم",
    xlSide: "النوع",
    xlDate: "التاريخ",
    xlQty: "الكمية",
    xlPrice: "السعر",
    xlCurrency: "العملة",
    xlFees: "الرسوم",
    xlTotal: "الإجمالي",
    xlBroker: "الوسيط",
    xlAvgCost: "متوسط التكلفة",
    xlAssetClass: "فئة الأصل",
    xlCurrentPct: "النسبة الحالية",
    xlTargetPct: "النسبة المستهدفة",
    xlDriftPct: "الانحراف",

    // --- metrics summary ---
    totalValue: "إجمالي القيمة",
    unrealizedPnl: "الربح/الخسارة غير المحققة",
    dailyChange: "التغير اليومي",
    estAnnualDividends: "التوزيعات السنوية المقدرة",
    yield: "العائد",

    // --- allocation charts ---
    allocByAssetType: "التوزيع حسب فئة الأصول",
    allocByBroker: "التوزيع حسب الوسيط / المحفظة",
    assetClassDistribution: "توزيع فئات الأصول",
    sectorAllocation: "التوزيع القطاعي",
    total: "الإجمالي",
    noData: "لا توجد بيانات",
    noSectorData: "لا توجد بيانات قطاعية",
    loadingSectors: "جارٍ تحميل القطاعات…",

    // --- heatmap ---
    portfolioHeatmap: "الخريطة الحرارية للمحفظة",
    heatmapLegend: "الحجم = الوزن · اللون = إجمالي الربح/الخسارة",
    noHoldings: "لا توجد أصول للعرض",
    noQuote: "لا يوجد سعر",
    today: "اليوم",

    // --- rebalancing ---
    smartRebalancing: "إعادة التوازن الذكية",
    driftThreshold: "حد الانحراف",
    onTarget: "ضمن الهدف",
    alert: "تنبيه",
    alerts: "تنبيهات",
    assetTypeCol: "فئة الأصل",
    currentCol: "الحالي",
    targetCol: "المستهدف",
    driftCol: "الانحراف",
    actionCol: "الإجراء",
    hold: "احتفاظ",
    trim: "تخفيض",
    addAction: "إضافة",
    targetsSumWarn: "مجموع الأهداف {sum}% — اضبطها لتصبح 100% لحساب الانحراف بدقة.",

    // --- dividend tracker ---
    dividendIncome: "دخل التوزيعات",
    perYearSuffix: "/سنة",
    perMonthApprox: "≈ {amount}/شهر",
    noDividendHoldings: "لا توجد أصول موزِّعة للأرباح.",

    // --- benchmark ---
    benchmarkComparison: "مقارنة بالمؤشر المرجعي",
    outperforming: "متفوّق",
    lagging: "متأخّر",
    myPortfolio: "محفظتي",
    benchmarkNote: "إجمالي العائد غير المحقق مقابل حركة المؤشر اليومية. اربط البيانات التاريخية لمقارنة لنفس الفترة.",

    // --- income calendar ---
    incomeCalendar: "تقويم الدخل",
    est12mo: "تقديري {amount} / 12 شهرًا",
    noProjectedIncome: "لا يوجد دخل توزيعات متوقع",
    forecastNote: "توقع مبني على معدل التوزيع السابق؛ قد تختلف التواريخ الفعلية.",

    // --- income goal ---
    incomeGoal: "هدف الدخل والتقدّم",
    target: "الهدف",
    perYrUnit: "/سنة",
    estAnnualIncome: "الدخل السنوي المقدّر",
    targetReached: "تم بلوغ الهدف — تغطي أصولك هدف دخلك السنوي.",
    remainingToTarget: "تحتاج {amount} إضافية من التوزيعات السنوية لبلوغ هدفك.",

    // --- health score ---
    healthTitle: "ما مدى صحة محفظتك",
    grade: "التقدير",
    effectiveHoldings: "عدد الأصول الفعّال",
    largestPosition: "أكبر مركز",
    largestSector: "أكبر قطاع",
    assetClasses: "فئات الأصول",
    healthNote: "الدرجة من تركّز الأصول (HHI)، وزن أكبر مركز وقطاع، وتنوّع فئات الأصول.",

    // --- compare ---
    compareTitle: "كيف تقارن",
    return: "العائد",
    compareNote: "المحفظة = إجمالي العائد غير المحقق. المؤشرات = آخر حركة يومية (مؤشر مباشر).",
    sp500: "ستاندرد آند بورز 500",
    kuwaitKwse: "الكويت (مؤشر السوق)",

    // --- analyst consensus ---
    analystTitle: "ماذا يرى المحللون",
    loading: "جارٍ التحميل…",
    fetchingCoverage: "جارٍ جلب تغطية المحللين…",
    noCoverage: "لا توجد تغطية محللين للأصول الحالية.",
    buy: "شراء",
    holdRating: "احتفاظ",
    sell: "بيع",
    basedOnRatings: "بناءً على {n} تقييمًا عبر {h} أصول",
    mean: "المتوسط",
    ratings: "تقييم",
    weightedConsensus: "إجماع مرجّح بالقيمة",
    footBenchAlpha: "ألفا إيجابي — اختياراتك تضيف {d}% فوق عائد السوق (بيتا) لمؤشر SPY.",
    footBenchBeta: "ألفا سلبي — تتأخر عن SPY بنسبة {d}%؛ العوائد مدفوعة بالسوق غالبًا (بيتا).",
    footBenchTrack: "تتبع المؤشر عن قرب (فرق {d}%) — الأداء غالبًا بيتا.",
    footIncomeAchieved: "تحقّق — أصولك تغطي بالكامل هدف الدخل السنوي.",
    footIncomeMomentum: "زخم — تجاوزت منتصف الطريق نحو هدفك {ccy} ({pct}%).",
    footIncomeFoundational: "تأسيس — تبني قاعدة دخلك ({pct}% من الهدف).",
    footCompareAhead: "تتقدّم على {name} بنسبة {d}% هذه الفترة — اختياراتك تضيف قيمة.",
    footCompareBehind: "تتأخر عن {name} بنسبة {d}% — راجع الأصول المتعثرة.",
    footCompareInline: "متوافق مع {name} ({d}%) — تتبع السوق عمومًا.",
    footGaugeBuy: "إجماع المؤسسات يميل للشراء (المتوسط {mean}/5) — يُفضّل التجميع.",
    footGaugeHold: "احتفاظ (المتوسط {mean}/5) — ينصح المحللون بالإبقاء على التعرّض الحالي.",
    footGaugeSell: "حذر من جهة البيع (المتوسط {mean}/5) — فكّر في تقليل التعرّض.",

    // --- strengths/weaknesses ---
    strengthsWeaknesses: "نقاط القوة والضعف",
    strengths: "نقاط القوة",
    risks: "المخاطر",

    // --- investments table ---
    investments: "الاستثمارات",
    searchPlaceholder: "ابحث بالرمز أو الاسم…",
    all: "الكل",
    colTicker: "الرمز",
    colName: "الاسم",
    colBroker: "الوسيط",
    colType: "النوع",
    colQty: "الكمية",
    colAvgCost: "متوسط التكلفة",
    colPrice: "السعر",
    colValue: "القيمة",
    colPnl: "الربح/الخسارة",
    actions: "إجراءات",
    deleteAsset: "حذف",
    increaseQty: "إضافة سهم",
    decreaseQty: "خصم سهم",
    estimatedAbbr: "تقديري",
    marketPriceUnavailable: "سعر السوق غير متاح",
    avgCostOverridden: "متوسط تكلفة يدوي",
    liveData: "بيانات مباشرة",
    offlineData: "وضع التكلفة",
    livePricesCount: "{n} سعر مباشر",
    colGrade: "التقييم",
    colTrend: "٧ أيام",
    valuation: "التقييم",
    profitability: "الربحية",
    divSafety: "أمان التوزيعات",
    divSafe: "آمن",
    divModerate: "متوسط",
    divRisk: "مخاطرة",
    sentimentTitle: "معنويات المحللين",
    sentStrongBuy: "شراء قوي",
    sentBuy: "شراء",
    sentHold: "احتفاظ",
    sentSell: "بيع",
    sentStrongSell: "بيع قوي",
    noMatch: "لا توجد أصول مطابقة للمرشّحات الحالية.",

    // --- transaction form ---
    addTransaction: "إضافة معاملة",
    portfolio: "المحفظة",
    assetType: "فئة الأصل",
    side: "الاتجاه",
    sideBuy: "شراء",
    sideSell: "بيع",
    ticker: "الرمز",
    assetName: "اسم الأصل",
    autoFilled: "يُملأ تلقائيًا من الرمز",
    date: "التاريخ",
    quantity: "الكمية",
    price: "السعر",
    currency: "العملة",
    fxToBase: "صرف ← الأساس",
    fees: "الرسوم",
    selectEllipsis: "اختر…",
    lookingUp: "جارٍ البحث…",
    tickerNotFound: "الرمز غير موجود",
    lookupFailed: "فشل البحث",

    // --- tooltip explanations ---
    tipAllocAssetType: "حصة هذه الفئة من إجمالي قيمة المحفظة.",
    tipAllocBroker: "نسبة القيمة الإجمالية المحفوظة لدى هذا الوسيط / المحفظة.",
    tipAssetClass: "حصة هذه الفئة من إجمالي قيمة المحفظة.",
    tipSector: "تعرّضك لهذا القطاع عبر جميع أصولك.",
    tipHeatmap: "حجم المربع يمثل وزن الأصل؛ واللون يمثل إجمالي الربح/الخسارة (يعكس تعديلات التكلفة اليدوية).",
    tipIncomeCalendar: "الدخل التقديري من التوزيعات المتوقع دفعه هذا الشهر.",
    tipCompare: "إجمالي عائدك غير المحقق مقابل آخر حركة لهذا المؤشر.",
    swWellDiversified: "تنويع جيد (الدرجة {score}/100)",
    swLimitedDiversification: "تنويع محدود (الدرجة {score}/100)",
    swConcentratedPosition: "تركّز في مركز واحد ({pct}%)",
    swHighSectorConcentration: "تركّز قطاعي مرتفع في {sector} ({pct}%)",
    swBroadSectorSpread: "تنوّع قطاعي واسع عبر {n} قطاعات",
    swStrongYield: "عائد دخل قوي ({pct}%)",
    swHealthyGain: "ربح غير محقق جيد (+{pct}%)",
    swDrawdown: "تراجع عن التكلفة ({pct}%)",
    swFavorableConsensus: "إجماع محللين إيجابي ({pct}% شراء)",
    swAnalystCaution: "حذر ملحوظ من المحللين ({pct}% بيع)",
    swMissingQuotes: "{n} أصل بدون سعر مباشر",
    swIncomeTargetReached: "تم بلوغ هدف الدخل السنوي",
    swAddHoldings: "أضف أصولًا لإظهار نقاط قوة المحفظة",
    swNoMajorRisks: "لا توجد مخاطر كبيرة عند الحدود الحالية",
  },
};

export function makeT(lang) {
  const d = DICT[lang] || DICT.en;
  return (key, vars) => {
    let s = d[key] != null ? d[key] : DICT.en[key] != null ? DICT.en[key] : key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
}

export function isRTL(lang) {
  return lang === "ar";
}

// ---- data-term localization (asset types, sectors, month labels) ------------
// These values originate from data (enums, Yahoo sectors, chart month labels)
// rather than UI copy, so they're localized via a separate lookup that falls
// back to the original English value when no translation exists.
const TERMS = {
  ar: {
    // asset types
    Equity: "أسهم",
    Bond: "سندات",
    "Mutual Fund": "صناديق استثمار",
    Crypto: "عملات رقمية",
    Other: "أخرى",
    // sector fallbacks (from inferSector)
    "Fixed Income": "الدخل الثابت",
    "Diversified Fund": "صندوق متنوّع",
    Unclassified: "غير مصنّف",
    // common Yahoo sectors
    Technology: "التقنية",
    "Financial Services": "الخدمات المالية",
    Financials: "القطاع المالي",
    Healthcare: "الرعاية الصحية",
    Energy: "الطاقة",
    Industrials: "الصناعات",
    "Consumer Cyclical": "السلع الكمالية",
    "Consumer Defensive": "السلع الأساسية",
    "Communication Services": "خدمات الاتصالات",
    Utilities: "المرافق",
    "Real Estate": "العقارات",
    "Basic Materials": "المواد الأساسية",
    // month labels (match finance.js MONTH_LABELS)
    Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
    Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر",
  },
};

// Localize a data value (sector/asset-type/month). Identity for English/unknown.
export function localize(lang, value) {
  if (value == null) return value;
  const m = TERMS[lang];
  return (m && m[value]) != null ? m[value] : value;
}

// Company-name localization keyed by ticker. Falls back to the original English
// name when no Arabic translation exists. Only swaps in Arabic.
const NAMES = {
  AAPL: "شركة آبل", MSFT: "مايكروسوفت", "BTC-USD": "بيتكوين", VFINX: "صندوق فانغارد 500",
  "KFH.KW": "بيت التمويل الكويتي", "NBK.KW": "بنك الكويت الوطني", "WARBA.KW": "بنك وربة",
  "ZAIN.KW": "زين", "GBK.KW": "بنك الخليج", "BOUB.KW": "بنك بوبيان",
  GOOGL: "ألفابت (جوجل)", GOOG: "ألفابت (جوجل)", AMZN: "أمازون", TSLA: "تسلا", META: "ميتا", NVDA: "إنفيديا",
  "ETH-USD": "إيثيريوم",
};
export function localizeName(lang, ticker, fallback) {
  if (lang === "ar" && ticker && NAMES[ticker]) return NAMES[ticker];
  return fallback != null ? fallback : ticker;
}

// Localize an analyst recommendationKey (e.g. "strong_buy") to Buy/Hold/Sell.
export function localizeRecommendation(lang, key) {
  if (!key) return null;
  const t = makeT(lang);
  const k = String(key).toLowerCase();
  if (k.includes("buy")) return t("buy");
  if (k.includes("sell") || k.includes("underperform") || k.includes("under")) return t("sell");
  return t("holdRating");
}
