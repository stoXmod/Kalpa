export type Lang = 'en' | 'si' | 'ta'

type Dict = {
  phaseBrowsing: string
  phaseCart: string
  phaseDelivery: string
  phaseCheckout: string
  phaseOrdered: string
  startOver: string
  addToCart: string
  payNow: string
  send: string
  yourCart: string
  total: string
  cartEmpty: string
  cartEmptyHint: string
  inputPlaceholderBrowsing: string
  inputPlaceholderDelivery: string
  inputPlaceholderSender: string
  inputPlaceholderGift: string
  inputPlaceholderConfirm: string
  inputPlaceholderOrdered: string
  welcomeTitle: string
  welcomeSubtitle: string
  chip1: string
  chip2: string
  chip3: string
  chip4: string
  hintCart: string
  hintDelivery: string
  hintSender: string
  hintGift: string
  hintConfirm: string
  restoreMsg: string
  startFresh: string
  icingPrompt: string
  icingAdd: string
  icingSkip: string
  inStock: string
  lowStock: string
  soldOut: string
  deliveryConfirmed: string
  notAvailableOn: string
  perishableWarning: string
  useThisDate: string
  viewOnKapruka: string
  details: string
  description: string
  variants: string
  thinkingSearch: string
  thinkingDelivery: string
  thinkingOrder: string
  thinkingTrack: string
  priceLocked: string
  orderRef: string
  noResultsTitle: string
  noResultsHint: string
  clickToView: string
  viewDetails: string
  compareSideBySide: string
  pickClosestArea: string
  category: string
  cartAddedTitle: string
  cartAddedMore: string
  cartAddedYes: string
  cartAddedNo: string
  inputPlaceholderAddress: string
  inputPlaceholderInstructions: string
  inputPlaceholderWrite: string
}

export const t: Record<Lang, Dict> = {
  en: {
    phaseBrowsing: 'Browsing',
    phaseCart: 'In Cart',
    phaseDelivery: 'Checking Delivery',
    phaseCheckout: 'Checkout',
    phaseOrdered: 'Order Placed',
    startOver: 'Start Over',
    addToCart: 'Add to Cart',
    payNow: 'Pay now →',
    send: 'Send',
    yourCart: 'Your cart',
    total: 'Total',
    cartEmpty: 'Your cart is empty.',
    cartEmptyHint: "Tell Kalpa what you're looking for!",
    inputPlaceholderBrowsing: 'What are you looking for today?',
    inputPlaceholderDelivery: 'Enter your city and delivery date…',
    inputPlaceholderSender: 'Your name and phone number…',
    inputPlaceholderGift: 'Add a gift message (or say skip)…',
    inputPlaceholderConfirm: "Say 'confirm' to place your order…",
    inputPlaceholderOrdered: 'Track your order or continue shopping…',
    inputPlaceholderAddress: 'Enter your full delivery address…',
    inputPlaceholderInstructions: 'Any special instructions? (or type none)…',
    inputPlaceholderWrite: 'Write a message…',
    welcomeTitle: 'I am Kalpa',
    welcomeSubtitle:
      "Kapruka means \"wishing tree\" in Sinhala. It's a tree that grants what you wish for. That's what I'm here to do.",
    chip1: 'Find a birthday cake for my dad in Kandy 🎂',
    chip2: 'I have LKR 3000 for a gift — what do you suggest?',
    chip3: 'I need flowers delivered tomorrow',
    chip4: 'Track my order',
    hintCart: 'Tell me your delivery city and date to continue',
    hintDelivery: 'Checking delivery options…',
    hintSender: 'Just need your name and phone to place the order',
    hintGift: 'Want to add a gift message?',
    hintConfirm: "Review the summary above and say 'confirm' to order",
    restoreMsg: 'Welcome back, your session has been restored',
    startFresh: 'Start fresh instead',
    icingPrompt: 'What would you like written on',
    icingAdd: 'Add message',
    icingSkip: 'No message',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    soldOut: 'Sold Out',
    deliveryConfirmed: 'Delivery confirmed',
    notAvailableOn: 'Not available on',
    perishableWarning: 'This item is perishable. Same-day or next-day delivery recommended.',
    useThisDate: 'Use this date →',
    viewOnKapruka: 'View on Kapruka.com ↗',
    details: 'Details',
    description: 'Description',
    variants: 'Variants',
    thinkingSearch: 'Searching the catalog…',
    thinkingDelivery: 'Checking delivery…',
    thinkingOrder: 'Placing your order…',
    thinkingTrack: 'Looking up your order…',
    priceLocked: 'Price locked for',
    orderRef: 'Order ref',
    noResultsTitle: 'Nothing found for that.',
    noResultsHint: 'Try a different keyword or browse by category.',
    clickToView: 'Click to view',
    viewDetails: 'View details',
    compareSideBySide: 'Compare side by side →',
    pickClosestArea: 'Pick closest area',
    category: 'Category',
    cartAddedTitle: 'added to your cart!',
    cartAddedMore: 'Would you like to add anything else?',
    cartAddedYes: 'Yes, show me more',
    cartAddedNo: 'No, checkout →',
  },
  si: {
    phaseBrowsing: 'බ්‍රවුස්',
    phaseCart: 'කාට්ටුව',
    phaseDelivery: 'බෙදාහැරීම',
    phaseCheckout: 'ගෙවීම',
    phaseOrdered: 'ඇණවුම් කරන ලදී',
    startOver: 'නැවත අරඹන්න',
    addToCart: 'කාට්ටුවට එක් කරන්න',
    payNow: 'ගෙවන්න →',
    send: 'යවන්න',
    yourCart: 'ඔබේ කාට්ටුව',
    total: 'මුළු',
    cartEmpty: 'ඔබේ කාට්ටුව හිස්.',
    cartEmptyHint: 'ඔබ සොයන්නේ කුමක්ද කල්පට කියන්න!',
    inputPlaceholderBrowsing: 'ඔබ සොයන්නේ කුමක්ද?',
    inputPlaceholderDelivery: 'නගරය සහ දිනය ඇතුළත් කරන්න…',
    inputPlaceholderSender: 'ඔබේ නම සහ දුරකථන අංකය…',
    inputPlaceholderGift: 'තෑගි පණිවිඩයක් එක් කරන්න…',
    inputPlaceholderConfirm: "'confirm' ලෙස පවසන්න…",
    inputPlaceholderOrdered: 'ඔබේ ඇණවුම සොයන්න…',
    inputPlaceholderAddress: 'ඔබේ සම්පූර්ණ ලිපිනය ඇතුළත් කරන්න…',
    inputPlaceholderInstructions: 'විශේෂ උපදෙස් තිබේද? (නැත්නම් none)…',
    inputPlaceholderWrite: 'පණිවිඩයක් ලියන්න…',
    welcomeTitle: 'මම කල්ප',
    welcomeSubtitle:
      'කප්රුක යනු සිංහලෙන් "කල්ප වෘක්ෂය" යන්නයි. එය ඔබ ප්‍රාර්ථනා කරන දෙය ලබා දෙන වෘක්ෂයකි. මාගේ කාර්යය එයයි.',
    chip1: 'මහනුවරට මගේ තාත්තාට උපන්දින කේක් එකක් සොයන්න 🎂',
    chip2: 'මට LKR 3000 ඇත — තෑග්ගක් යෝජනා කරන්න',
    chip3: 'හෙට මල් අවශ්‍යයි',
    chip4: 'මගේ ඇණවුම සොයන්න',
    hintCart: 'ඉදිරියට යාමට නගරය සහ දිනය කියන්න',
    hintDelivery: 'බෙදාහැරීම පරීක්ෂා කරයි…',
    hintSender: 'ඇණවුම සඳහා නම සහ දුරකථන අංකය අවශ්‍යයි',
    hintGift: 'තෑගි පණිවිඩයක් එක් කරන්නද?',
    hintConfirm: "'confirm' කියන්න",
    restoreMsg: 'නැවත සාදරයෙන් පිළිගනිමු, ඔබේ සැසිය ප්‍රතිස්ථාපනය විය',
    startFresh: 'අලුතින් අරඹන්න',
    icingPrompt: 'කේක් එක මත ලියන්නේ කුමක්ද',
    icingAdd: 'පණිවිඩය එක් කරන්න',
    icingSkip: 'පණිවිඩයක් නැත',
    inStock: 'තොගයේ ඇත',
    lowStock: 'අඩු තොගය',
    soldOut: 'අවසන්',
    deliveryConfirmed: 'බෙදාහැරීම තහවුරු කරන ලදී',
    notAvailableOn: 'ලබා ගත නොහැක',
    perishableWarning: 'මෙය නශ්‍ය වර්ගයකි. එදිනම හෝ පසුදින බෙදාහැරීම නිර්දේශ කෙරේ.',
    useThisDate: 'මෙම දිනය භාවිතා කරන්න →',
    viewOnKapruka: 'Kapruka.com හි බලන්න ↗',
    details: 'විස්තර',
    description: 'විවරණය',
    variants: 'ප්‍රභේද',
    thinkingSearch: 'කැටලොගය පරීක්ෂා කරයි…',
    thinkingDelivery: 'බෙදාහැරීම පරීක්ෂා කරයි…',
    thinkingOrder: 'ඇණවුම තබයි…',
    thinkingTrack: 'ඇණවුම සොයයි…',
    priceLocked: 'මිල අගුළු දමා ඇත',
    orderRef: 'ඇණවුම් අංකය',
    noResultsTitle: 'කිසිවක් හමු නොවීය.',
    noResultsHint: 'වෙනත් වචනයක් උත්සාහ කරන්න.',
    clickToView: 'ක්ලික් කර බලන්න',
    viewDetails: 'විස්තර බලන්න',
    compareSideBySide: 'සංසන්දනය කරන්න →',
    pickClosestArea: 'ළඟම ප්‍රදේශය තෝරන්න',
    category: 'වර්ගය',
    cartAddedTitle: 'කාට්ටුවට එක් කළා!',
    cartAddedMore: 'ඔබට තවත් යමක් එක් කිරීමට අවශ්‍යද?',
    cartAddedYes: 'ඔව්, තව පෙන්වන්න',
    cartAddedNo: 'නැහැ, ගෙවන්න →',
  },
  ta: {
    phaseBrowsing: 'உலாவல்',
    phaseCart: 'கார்ட்டில்',
    phaseDelivery: 'டெலிவரி சரிபார்ப்பு',
    phaseCheckout: 'செக்அவுட்',
    phaseOrdered: 'ஆர்டர் வைக்கப்பட்டது',
    startOver: 'மீண்டும் தொடங்கு',
    addToCart: 'கார்ட்டில் சேர்',
    payNow: 'இப்போது செலுத்து →',
    send: 'அனுப்பு',
    yourCart: 'உங்கள் கார்ட்',
    total: 'மொத்தம்',
    cartEmpty: 'உங்கள் கார்ட் காலியாக உள்ளது.',
    cartEmptyHint: 'என்ன தேடுகிறீர்கள் என கவியிடம் சொல்லுங்கள்!',
    inputPlaceholderBrowsing: 'என்ன தேடுகிறீர்கள்?',
    inputPlaceholderDelivery: 'உங்கள் நகரம் மற்றும் தேதியை உள்ளிடவும்…',
    inputPlaceholderSender: 'உங்கள் பெயர் மற்றும் தொலைபேசி…',
    inputPlaceholderGift: 'பரிசு செய்தியைச் சேர்க்கவும்…',
    inputPlaceholderConfirm: "'confirm' என்று சொல்லுங்கள்…",
    inputPlaceholderOrdered: 'உங்கள் ஆர்டரைக் கண்காணிக்கவும்…',
    inputPlaceholderAddress: 'உங்கள் முழு முகவரியை உள்ளிடவும்…',
    inputPlaceholderInstructions: "சிறப்பு அறிவுறுத்தல்கள் உள்ளதா? (அல்லது 'none')…",
    inputPlaceholderWrite: 'செய்தியை எழுதுங்கள்…',
    welcomeTitle: 'நான் கல்பா',
    welcomeSubtitle:
      'கப்ருகா என்பது சிங்களத்தில் "விருப்ப மரம்" ஆகும். இது விரும்பியதைத் தரும் மரம். அதைத்தான் நான் செய்கிறேன்.',
    chip1: 'காண்டியில் எனது அப்பாவுக்கு பிறந்தநாள் கேக் 🎂',
    chip2: 'எனக்கு LKR 3000 உள்ளது — பரிசு பரிந்துரையுங்கள்',
    chip3: 'நாளை மலர்கள் தேவை',
    chip4: 'எனது ஆர்டரைக் கண்காணி',
    hintCart: 'தொடர நகரம் மற்றும் தேதியைச் சொல்லுங்கள்',
    hintDelivery: 'டெலிவரி சரிபார்க்கப்படுகிறது…',
    hintSender: 'ஆர்டர் வைக்க பெயரும் எண்ணும் தேவை',
    hintGift: 'பரிசு செய்தியைச் சேர்க்க விரும்புகிறீர்களா?',
    hintConfirm: "'confirm' என்று சொல்லுங்கள்",
    restoreMsg: 'மீண்டும் வரவேற்கிறோம், அமர்வு மீட்டெடுக்கப்பட்டது',
    startFresh: 'புதிதாகத் தொடங்கு',
    icingPrompt: 'கேக்கில் என்ன எழுத வேண்டும்',
    icingAdd: 'செய்தியைச் சேர்',
    icingSkip: 'செய்தி இல்லை',
    inStock: 'கையிருப்பில்',
    lowStock: 'குறைவான கையிருப்பு',
    soldOut: 'விற்றுத் தீர்ந்தது',
    deliveryConfirmed: 'டெலிவரி உறுதி',
    notAvailableOn: 'இந்த தேதியில் கிடைக்கவில்லை',
    perishableWarning: 'இது அழிந்துபோகக்கூடியது. அதே நாள் / மறுநாள் டெலிவரி பரிந்துரை.',
    useThisDate: 'இந்த தேதியைப் பயன்படுத்து →',
    viewOnKapruka: 'Kapruka.com இல் பார் ↗',
    details: 'விவரங்கள்',
    description: 'விளக்கம்',
    variants: 'வகைகள்',
    thinkingSearch: 'பட்டியலைத் தேடுகிறேன்…',
    thinkingDelivery: 'டெலிவரி சரிபார்க்கிறேன்…',
    thinkingOrder: 'ஆர்டர் வைக்கிறேன்…',
    thinkingTrack: 'ஆர்டர் தேடுகிறேன்…',
    priceLocked: 'விலை பூட்டப்பட்டுள்ளது',
    orderRef: 'ஆர்டர் ref',
    noResultsTitle: 'எதுவும் கிடைக்கவில்லை.',
    noResultsHint: 'வேறு வார்த்தையை முயற்சிக்கவும்.',
    clickToView: 'பார்க்க கிளிக் செய்யவும்',
    viewDetails: 'விவரங்களை காண்க',
    compareSideBySide: 'ஒப்பிட்டுப் பார்க்க →',
    pickClosestArea: 'அருகிலுள்ள பகுதியைத் தேர்ந்தெடுக்கவும்',
    category: 'வகை',
    cartAddedTitle: 'உங்கள் கார்ட்டில் சேர்க்கப்பட்டது!',
    cartAddedMore: 'வேறேதேனும் சேர்க்க விரும்புகிறீர்களா?',
    cartAddedYes: 'ஆம், மேலும் காட்டு',
    cartAddedNo: 'இல்லை, வெளியேறு →',
  },
}
