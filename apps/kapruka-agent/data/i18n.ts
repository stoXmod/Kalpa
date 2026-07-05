export type Lang = 'en' | 'si' | 'ta'

export type Dict = {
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
  chip5: string
  chip6: string
  hintBrowsing: string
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
  thinkingMessages: string[]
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
  resetConfirmTitle: string
  resetConfirmBody: string
  cancel: string
  showMore: string
  clearCart: string
  clearCartConfirmTitle: string
  clearCartConfirmBody: string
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
    welcomeTitle: 'I am Kalpa 👋🏽',
    welcomeSubtitle:
      "In Sri Lankan legend, the Kapruka is a celestial tree that grants your deepest wishes. I am Kalpa, its digital form—tell me what you need, and I'll make it happen.",
    chip1: 'Track my order',
    chip2: 'Suggest me a gift for a birthday',
    chip3: 'I need flowers tomorrow',
    chip4: 'Looking for a gift for my girlfriend',
    chip5: 'Looking for a gift for my boyfriend',
    chip6: 'What are the gifts within my budget range?',
    hintBrowsing: 'Browse and add an item to your cart',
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
    thinkingMessages: [
      'Thinking…',
      'Searching the catalog…',
      'Finding the best options…',
      'Almost there…',
    ],
    priceLocked: 'Price locked for',
    orderRef: 'Order ref',
    noResultsTitle: 'Nothing found for that.',
    noResultsHint: 'Try a different keyword or browse by category.',
    clickToView: 'Click to view',
    viewDetails: 'View details',
    compareSideBySide: 'Compare side by side →',
    pickClosestArea: 'Pick closest area',
    category: 'Category',
    cartAddedTitle: 'Added to cart!',
    cartAddedMore: 'Would you like to add anything else?',
    cartAddedYes: 'Yes, show me more',
    cartAddedNo: 'No, proceed to checkout →',
    resetConfirmTitle: 'Start over?',
    resetConfirmBody:
      'Are you sure you want to start a new session? Your current progress and cart will be cleared.',
    cancel: 'Cancel',
    showMore: 'Show More',
    clearCart: 'Clear Cart',
    clearCartConfirmTitle: 'Clear cart?',
    clearCartConfirmBody: 'Are you sure you want to remove all items from your cart?',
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
    welcomeTitle: 'මම කල්ප 👋🏽',
    welcomeSubtitle:
      'ඔබේ පැතුම් ඉටු කරන කප්රුකක් ගැන අහලා තියෙනවා නේද? මම ඒ කප්රුකේ ඩිජිටල් ස්වරූපය, කල්ප. ඔබට අවශ්‍ය මොනවාද කියලා මට කියන්න, මම ඒක කරලා දෙන්නම්.',
    chip1: 'මගේ ඇණවුම සොයන්න',
    chip2: 'උපන්දින තෑග්ගක් යෝජනා කරන්න',
    chip3: 'මට හෙට මල් අවශ්‍යයි',
    chip4: 'මගේ පෙම්වතියට තෑග්ගක් සොයනවා',
    chip5: 'මගේ පෙම්වතාට තෑග්ගක් සොයනවා',
    chip6: 'මගේ අයවැයට ගැලපෙන තෑගි මොනවාද?',
    hintBrowsing: 'භාණ්ඩ බලලා ඔබේ කරත්තයට එකතු කරන්න',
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
    thinkingMessages: [
      'කල්පනා කරමින්…',
      'කැටලොගය පරීක්ෂා කරයි…',
      'හොඳම දේ සොයමින්…',
      'තව සුළු මොහොතකින්…',
    ],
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
    resetConfirmTitle: 'නැවත අරඹන්නද?',
    resetConfirmBody:
      'ඔබට නව සැසියක් ආරම්භ කිරීමට අවශ්‍ය බව විශ්වාසද? ඔබේ වර්තමාන ප්‍රගතිය සහ කරත්තය මකා දැමෙනු ඇත.',
    cancel: 'අවලංගු කරන්න',
    showMore: 'තවත් පෙන්වන්න',
    clearCart: 'සියල්ල ඉවත් කරන්න',
    clearCartConfirmTitle: 'කරත්තය හිස් කරන්නද?',
    clearCartConfirmBody: 'ඔබගේ කරත්තයෙන් සියලුම අයිතම ඉවත් කිරීමට ඔබට විශ්වාසද?',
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
    welcomeTitle: 'நான் கல்பா 👋🏽',
    welcomeSubtitle:
      'இலங்கை இதிகாசங்களில், கப்ருகா என்பது உங்கள் விருப்பங்களை நிறைவேற்றும் ஒரு தெய்வீக மரமாகும். நான் கல்பா, அதன் டிஜிட்டல் வடிவம்—உங்களுக்கு என்ன வேண்டும் என்று சொல்லுங்கள், நான் அதை நிறைவேற்றுகிறேன்.',
    chip1: 'எனது ஆர்டரைக் கண்காணி',
    chip2: 'பிறந்தநாளுக்கு ஒரு பரிசைப் பரிந்துரைக்கவும்',
    chip3: 'எனக்கு நாளை மலர்கள் தேவை',
    chip4: 'எனது காதலிக்கு பரிசு தேடுகிறேன்',
    chip5: 'எனது காதலனுக்கு பரிசு தேடுகிறேன்',
    chip6: 'என் பட்ஜெட்டிற்குள் உள்ள பரிசுகள் என்ன?',
    hintBrowsing: 'பொருட்களைப் பார்த்து உங்கள் கார்ட்டில் சேருங்கள்',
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
    thinkingMessages: [
      'யோசிக்கிறேன்…',
      'பட்டியலைத் தேடுகிறேன்…',
      'சிறந்ததைத் தேடுகிறேன்…',
      'கிட்டத்தட்ட முடிந்துவிட்டது…',
    ],
    priceLocked: 'விலை பூட்டப்பட்டுள்ளது',
    orderRef: 'ஆர்டர் ref',
    noResultsTitle: 'எதுவும் கிடைக்கவில்லை.',
    noResultsHint: 'வேறு வார்த்தையை முயற்சிக்கவும்.',
    clickToView: 'பார்க்க கிளிக் செய்யவும்',
    viewDetails: 'விவரங்களை காண்க',
    compareSideBySide: 'ஒப்பிட்டுப் பார்க்க →',
    pickClosestArea: 'அருகிலுள்ள பகுதியைத் தேர்ந்தெடுக்கவும்',
    category: 'வகை',
    cartAddedTitle: 'கார்ட்டில் சேர்க்கப்பட்டது!',
    cartAddedMore: 'வேறேதேனும் சேர்க்க விரும்புகிறீர்களா?',
    cartAddedYes: 'ஆம், மேலும் காட்டுங்கள்',
    cartAddedNo: 'இல்லை, செக்அவுட் செய் →',
    resetConfirmTitle: 'மீண்டும் தொடங்கவா?',
    resetConfirmBody:
      'புதிய அமர்வைத் தொடங்க விரும்புகிறீர்களா? உங்கள் தற்போதைய முன்னேற்றம் மற்றும் கார்ட் அழிக்கப்படும்.',
    cancel: 'ரத்துசெய்',
    showMore: 'மேலும் காட்டு',
    clearCart: 'அனைத்தையும் அகற்று',
    clearCartConfirmTitle: 'கூடையை அழிக்கவா?',
    clearCartConfirmBody: 'உங்கள் கூடையில் உள்ள அனைத்து பொருட்களையும் நீக்க விரும்புகிறீர்களா?',
  },
}
