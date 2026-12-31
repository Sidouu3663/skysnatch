// ==========================================
// SkySnatch — Clean, Unified Live Engine
// ==========================================
lucide.createIcons();

// Travelpayouts API token is stored securely as a secret inside Cloudflare Worker (never expose it in frontend code).
const TP_MARKER = '628289';
const DUFFEL_TOKEN = localStorage.getItem('duffel_token') || '';

const currencies = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  DZD: { symbol: 'د.ج', rate: 135 },
  SAR: { symbol: 'ر.س', rate: 3.75 },
  AED: { symbol: 'د.إ', rate: 3.67 }
};

let currentCurrency = 'USD';
let currentSort = 'cheapest';
let currentTripType = 'roundtrip';
let lastFetchedFlights = [];
let currentLang = localStorage.getItem('skysnatch_lang') || 'ar';

function formatPrice(usdAmount) {
  const { symbol, rate } = currencies[currentCurrency];
  return `${Math.round(usdAmount * rate).toLocaleString()} ${symbol}`;
}

function extractIATA(str, fallback) {
  const match = str.match(/\(([A-Z]{3})\)/);
  return match ? match[1] : fallback;
}

// ==========================================
// International Airports by Country
// ==========================================
const worldAirports = [
  // العالم العربي
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار هواري بومدين الدولي - الجزائر', code: 'ALG' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار أحمد بن بلة الدولي - وهران', code: 'ORN' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار محمد بوضياف الدولي - قسنطينة', code: 'CZL' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار رابح بيطاط الدولي - عنابة', code: 'AAE' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار زناتة الدولي - تلمسان', code: 'TLM' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار محمد الخامس الدولي - الدار البيضاء', code: 'CMN' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار مراكش المنارة الدولي', code: 'RAK' },
  { flag: '🇹🇳', country: 'تونس', name: 'مطار تونس قرطاج الدولي', code: 'TUN' },
  { flag: '🇱🇾', country: 'ليبيا', name: 'مطار معيتيقة الدولي - طرابلس', code: 'MJI' },
  { flag: '🇪🇬', country: 'مصر', name: 'مطار القاهرة الدولي', code: 'CAI' },
  { flag: '🇪🇬', country: 'مصر', name: 'مطار برج العرب الدولي - الإسكندرية', code: 'HBE' },
  { flag: '🇪🇬', country: 'مصر', name: 'مطار شرم الشيخ الدولي', code: 'SSH' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك خالد الدولي - الرياض', code: 'RUH' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك عبدالعزيز الدولي - جدة', code: 'JED' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك فهد الدولي - الدمام', code: 'DMM' },
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار دبي الدولي', code: 'DXB' },
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار زايد الدولي - أبوظبي', code: 'AUH' },
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار الشارقة الدولي', code: 'SHJ' },
  { flag: '🇶🇦', country: 'قطر', name: 'مطار حمد الدولي - الدوحة', code: 'DOH' },
  { flag: '🇰🇼', country: 'الكويت', name: 'مطار الكويت الدولي', code: 'KWI' },
  { flag: '🇧🇭', country: 'البحرين', name: 'مطار البحرين الدولي', code: 'BAH' },
  { flag: '🇴🇲', country: 'عمان', name: 'مطار مسقط الدولي', code: 'MCT' },
  { flag: '🇯🇴', country: 'الأردن', name: 'مطار الملكة علياء الدولي - عمان', code: 'AMM' },
  { flag: '🇱🇧', country: 'لبنان', name: 'مطار رفيق الحريري الدولي - بيروت', code: 'BEY' },
  { flag: '🇮🇶', country: 'العراق', name: 'مطار بغداد الدولي', code: 'BGW' },
  { flag: '🇲🇷', country: 'موريتانيا', name: 'مطار نواكشوط الدولي', code: 'NKC' },
  { flag: '🇸🇩', country: 'السودان', name: 'مطار بورتسودان الدولي', code: 'PZU' },
  // أوروبا
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار باريس شارل ديغول الدولي', code: 'CDG' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار باريس أورلي الدولي', code: 'ORY' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار ليون سانت إكزوبيري الدولي', code: 'LYS' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار مارسيليا بروفانس الدولي', code: 'MRS' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار إسطنبول الدولي', code: 'IST' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار صبيحة كوكجن الدولي - إسطنبول', code: 'SAW' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار أنطاليا الدولي', code: 'AYT' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن هيثرو الدولي', code: 'LHR' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن غاتويك الدولي', code: 'LGW' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار مدريد باراخاس الدولي', code: 'MAD' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار برشلونة الدولي', code: 'BCN' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار روما فيوميتشينو الدولي', code: 'FCO' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار ميلانو مالبينسا الدولي', code: 'MXP' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار فرانكفورت الدولي', code: 'FRA' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار ميونخ الدولي', code: 'MUC' },
  { flag: '🇳🇱', country: 'هولندا', name: 'مطار أمستردام سخيبول الدولي', code: 'AMS' },
  { flag: '🇧🇪', country: 'بلجيكا', name: 'مطار بروكسل الدولي', code: 'BRU' },
  { flag: '🇨🇭', country: 'سويسرا', name: 'مطار زيورخ الدولي', code: 'ZRH' },
  { flag: '🇨🇭', country: 'سويسرا', name: 'مطار جنيف الدولي', code: 'GVA' },
  { flag: '🇦🇹', country: 'النمسا', name: 'مطار فيينا الدولي', code: 'VIE' },
  { flag: '🇵🇹', country: 'البرتغال', name: 'مطار لشبونة الدولي', code: 'LIS' },
  { flag: '🇬🇷', country: 'اليونان', name: 'مطار أثينا الدولي', code: 'ATH' },
  { flag: '🇵🇱', country: 'بولندا', name: 'مطار وارسو شوبان الدولي', code: 'WAW' },
  { flag: '🇨🇿', country: 'التشيك', name: 'مطار براغ الدولي', code: 'PRG' },
  { flag: '🇭🇺', country: 'المجر', name: 'مطار بودابست الدولي', code: 'BUD' },
  { flag: '🇸🇪', country: 'السويد', name: 'مطار ستوكهولم أرلاندا الدولي', code: 'ARN' },
  { flag: '🇳🇴', country: 'النرويج', name: 'مطار أوسلو الدولي', code: 'OSL' },
  { flag: '🇩🇰', country: 'الدنمارك', name: 'مطار كوبنهاغن الدولي', code: 'CPH' },
  { flag: '🇫🇮', country: 'فنلندا', name: 'مطار هلسنكي الدولي', code: 'HEL' },
  { flag: '🇮🇪', country: 'أيرلندا', name: 'مطار دبلن الدولي', code: 'DUB' },
  { flag: '🇷🇺', country: 'روسيا', name: 'مطار شيريميتيفو الدولي - موسكو', code: 'SVO' },
  { flag: '🇷🇴', country: 'رومانيا', name: 'مطار بوخارست الدولي', code: 'OTP' },
  // آسيا
  { flag: '🇯🇵', country: 'اليابان', name: 'مطار طوكيو هانيدا الدولي', code: 'HND' },
  { flag: '🇰🇷', country: 'كوريا الجنوبية', name: 'مطار إنتشون الدولي - سيول', code: 'ICN' },
  { flag: '🇨🇳', country: 'الصين', name: 'مطار بكين العاصمة الدولي', code: 'PEK' },
  { flag: '🇨🇳', country: 'الصين', name: 'مطار شنغهاي بودونغ الدولي', code: 'PVG' },
  { flag: '🇲🇾', country: 'ماليزيا', name: 'مطار كوالالمبور الدولي', code: 'KUL' },
  { flag: '🇸🇬', country: 'سنغافورة', name: 'مطار شانغي الدولي - سنغافورة', code: 'SIN' },
  { flag: '🇹🇭', country: 'تايلاند', name: 'مطار سوفارنابومي الدولي - بانكوك', code: 'BKK' },
  { flag: '🇮🇩', country: 'إندونيسيا', name: 'مطار بالي نغوراه راي الدولي', code: 'DPS' },
  { flag: '🇮🇳', country: 'الهند', name: 'مطار إنديرا غاندي الدولي - نيودلهي', code: 'DEL' },
  { flag: '🇵🇰', country: 'باكستان', name: 'مطار إسلام أباد الدولي', code: 'ISB' },
  { flag: '🇵🇭', country: 'الفلبين', name: 'مطار مانيلا الدولي', code: 'MNL' },
  { flag: '🇻🇳', country: 'فيتنام', name: 'مطار تان سون نهات - هو تشي منه', code: 'SGN' },
  { flag: '🇦🇿', country: 'أذربيجان', name: 'مطار حيدر علييف الدولي - باكو', code: 'GYD' },
  { flag: '🇬🇪', country: 'جورجيا', name: 'مطار تبليسي الدولي', code: 'TBS' },
  { flag: '🇲🇻', country: 'المالديف', name: 'مطار فيلانا الدولي - ماليه', code: 'MLE' },
  // الأمريكتان وأوقيانوسيا
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار جون كينيدي الدولي - نيويورك', code: 'JFK' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار لوس أنجلوس الدولي', code: 'LAX' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار ميامي الدولي', code: 'MIA' },
  { flag: '🇨🇦', country: 'كندا', name: 'مطار مونتريال ترودو الدولي', code: 'YUL' },
  { flag: '🇨🇦', country: 'كندا', name: 'مطار تورونتو بيرسون الدولي', code: 'YYZ' },
  { flag: '🇧🇷', country: 'البرازيل', name: 'مطار غواروليوس الدولي - ساو باولو', code: 'GRU' },
  { flag: '🇲🇽', country: 'المكسيك', name: 'مطار مكسيكو سيتي الدولي', code: 'MEX' },
  { flag: '🇦🇷', country: 'الأرجنتين', name: 'مطار إيزيزا الدولي - بوينس آيرس', code: 'EZE' },
  { flag: '🇨🇴', country: 'كولومبيا', name: 'مطار إل دورادو الدولي - بوغوتا', code: 'BOG' },
  { flag: '🇦🇺', country: 'أستراليا', name: 'مطار سيدني الدولي', code: 'SYD' },
  { flag: '🇳🇿', country: 'نيوزيلندا', name: 'مطار أوكلاند الدولي', code: 'AKL' },
  // أفريقيا
  { flag: '🇿🇦', country: 'جنوب أفريقيا', name: 'مطار أو آر تامبو - جوهانسبرغ', code: 'JNB' },
  { flag: '🇳🇬', country: 'نيجيريا', name: 'مطار مورتالا محمد الدولي - لاغوس', code: 'LOS' },
  { flag: '🇰🇪', country: 'كينيا', name: 'مطار جومو كينياتا - نيروبي', code: 'NBO' },
  { flag: '🇸🇳', country: 'السنغال', name: 'مطار بليز دياغني - داكار', code: 'DSS' },
  { flag: '🇪🇹', country: 'إثيوبيا', name: 'مطار بولي الدولي - أديس أبابا', code: 'ADD' },
  // مطارات دولية إضافية للدول الموجودة
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار عبان رمضان الدولي - بجاية', code: 'BJA' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار 8 ماي 1945 الدولي - سطيف', code: 'QSF' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار محمد خيضر الدولي - بسكرة', code: 'BSK' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار فرحات عباس الدولي - جيجل', code: 'GJL' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار مصطفى بن بولعيد الدولي - باتنة', code: 'BLJ' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار حاج باي أخاموك الدولي - تمنراست', code: 'TMR' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار واد إرارة الدولي - حاسي مسعود', code: 'HME' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار طنجة ابن بطوطة الدولي', code: 'TNG' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار أغادير المسيرة الدولي', code: 'AGA' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار فاس سايس الدولي', code: 'FEZ' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار الرباط سلا الدولي', code: 'RBA' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار وجدة أنجاد الدولي', code: 'OUD' },
  { flag: '🇹🇳', country: 'تونس', name: 'مطار المنستير الحبيب بورقيبة الدولي', code: 'MIR' },
  { flag: '🇹🇳', country: 'تونس', name: 'مطار جربة جرجيس الدولي', code: 'DJE' },
  { flag: '🇹🇳', country: 'تونس', name: 'مطار النفيضة الحمامات الدولي', code: 'NBE' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الأمير محمد بن عبدالعزيز الدولي - المدينة المنورة', code: 'MED' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار أبها الدولي', code: 'AHB' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار نيس كوت دازور الدولي', code: 'NCE' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار تولوز بلانياك الدولي', code: 'TLS' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار بوردو ميرينياك الدولي', code: 'BOD' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار نانت أتلانتيك الدولي', code: 'NTE' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار إيسنبوغا الدولي - أنقرة', code: 'ESB' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار عدنان مندريس الدولي - إزمير', code: 'ADB' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار طرابزون الدولي', code: 'TZX' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار ميلاس بودروم الدولي', code: 'BJV' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار مانشستر الدولي', code: 'MAN' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن ستانستيد الدولي', code: 'STN' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن لوتن الدولي', code: 'LTN' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار برمنغهام الدولي', code: 'BHX' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار إدنبرة الدولي', code: 'EDI' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار مالقة الدولي', code: 'AGP' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار بالما دي مايوركا الدولي', code: 'PMI' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار أليكانتي الدولي', code: 'ALC' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار فالنسيا الدولي', code: 'VLC' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار البندقية ماركو بولو الدولي', code: 'VCE' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار نابولي الدولي', code: 'NAP' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار بولونيا الدولي', code: 'BLQ' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار ميلانو بيرغامو الدولي', code: 'BGY' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار برلين براندنبورغ الدولي', code: 'BER' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار دوسلدورف الدولي', code: 'DUS' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار هامبورغ الدولي', code: 'HAM' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار شتوتغارت الدولي', code: 'STR' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار شيكاغو أوهير الدولي', code: 'ORD' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار أتلانتا الدولي', code: 'ATL' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار سان فرانسيسكو الدولي', code: 'SFO' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار واشنطن دالاس الدولي', code: 'IAD' },
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار بوسطن لوغان الدولي', code: 'BOS' },
  { flag: '🇨🇦', country: 'كندا', name: 'مطار فانكوفر الدولي', code: 'YVR' },
  { flag: '🇨🇦', country: 'كندا', name: 'مطار كالغاري الدولي', code: 'YYC' },
  // دول سياحية وسفر إضافية
  { flag: '🇭🇰', country: 'هونغ كونغ', name: 'مطار هونغ كونغ الدولي', code: 'HKG' },
  { flag: '🇹🇼', country: 'تايوان', name: 'مطار تايوان تاويوان الدولي - تايبيه', code: 'TPE' },
  { flag: '🇨🇾', country: 'قبرص', name: 'مطار لارنكا الدولي', code: 'LCA' },
  { flag: '🇲🇹', country: 'مالطا', name: 'مطار مالطا الدولي', code: 'MLA' },
  { flag: '🇭🇷', country: 'كرواتيا', name: 'مطار زغرب الدولي', code: 'ZAG' },
  { flag: '🇭🇷', country: 'كرواتيا', name: 'مطار دوبروفنيك الدولي', code: 'DBV' },
  { flag: '🇷🇸', country: 'صربيا', name: 'مطار بلغراد نيكولا تسلا الدولي', code: 'BEG' },
  { flag: '🇧🇬', country: 'بلغاريا', name: 'مطار صوفيا الدولي', code: 'SOF' },
  { flag: '🇦🇲', country: 'أرمينيا', name: 'مطار زفارتنوتس الدولي - يريفان', code: 'EVN' },
  { flag: '🇰🇿', country: 'كازاخستان', name: 'مطار ألماتي الدولي', code: 'ALA' },
  { flag: '🇺🇿', country: 'أوزبكستان', name: 'مطار طشقند الدولي', code: 'TAS' },
  { flag: '🇱🇰', country: 'سريلانكا', name: 'مطار باندارانايكا الدولي - كولومبو', code: 'CMB' },
  { flag: '🇳🇵', country: 'نيبال', name: 'مطار تريبوفان الدولي - كاتماندو', code: 'KTM' },
  { flag: '🇧🇩', country: 'بنغلاديش', name: 'مطار حضرة شاه جلال الدولي - دكا', code: 'DAC' },
  { flag: '🇵🇪', country: 'بيرو', name: 'مطار خورخي تشافيز الدولي - ليما', code: 'LIM' },
  { flag: '🇨🇱', country: 'تشيلي', name: 'مطار أرتورو ميرينو بينيتيز الدولي - سانتياغو', code: 'SCL' },
  { flag: '🇩🇴', country: 'الدومينيكان', name: 'مطار بونتا كانا الدولي', code: 'PUJ' },
  { flag: '🇲🇺', country: 'موريشيوس', name: 'مطار سير سيووساغور رامغولام الدولي', code: 'MRU' },
  { flag: '🇹🇿', country: 'تنزانيا', name: 'مطار زنجبار الدولي', code: 'ZNZ' },
  { flag: '🇬🇭', country: 'غانا', name: 'مطار كوتوكا الدولي - أكرا', code: 'ACC' }
];

// ==========================================
// Live APIs: Travelpayouts + Duffel
// ==========================================
async function fetchWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

const CF_WORKER_URL = 'https://skysnatch-api.jackmilo039.workers.dev';

function computeArrivalTime(departureAt, durationMin) {
  if (!departureAt || !durationMin) return '—';
  const dt = new Date(departureAt);
  if (Number.isNaN(dt.getTime())) return '—';
  const arr = new Date(dt.getTime() + durationMin * 60000);
  const hh = String(arr.getHours()).padStart(2, '0');
  const mm = String(arr.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

async function fetchTravelpayouts(originCode, destCode, departMonth) {
  const limit = destCode ? 10 : 15;
  const queryConfigs = [
    new URLSearchParams({ origin: originCode, limit: String(limit), ...(destCode ? { destination: destCode } : {}), ...(departMonth ? { depart: departMonth } : {}) }),
    new URLSearchParams({ origin: originCode, limit: String(limit), ...(destCode ? { destination: destCode } : {}) })
  ];

  for (const params of queryConfigs) {
    try {
      const res = await fetchWithTimeout(`${CF_WORKER_URL}/?${params.toString()}`, {}, 8000);
      if (!res.ok) continue;
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        return json.data.map((item, idx) => {
          const durMin = item.duration_to || item.duration || 0;
          return {
            id: `tp-${idx}`,
            source: 'Travelpayouts',
            airline: item.airline || 'طيران دولي',
            code: item.airline || 'TP',
            from: item.origin || originCode,
            to: item.destination || destCode || '—',
            departTime: item.departure_at ? item.departure_at.slice(11, 16) : '—',
            arriveTime: computeArrivalTime(item.departure_at, durMin),
            duration: durMin ? `${Math.floor(durMin / 60)}س ${durMin % 60}د` : 'رحلة دولية',
            durationMin: durMin || 240,
            stops: item.transfers || 0,
            priceUSD: item.price,
            badgeKey: idx === 0 ? 'cheapest' : 'live',
            badge: idx === 0 ? 'أرخص سعر حقيقي' : 'سعر مباشر',
            link: `https://www.aviasales.com${item.link}&marker=${TP_MARKER}`
          };
        });
      }
    } catch (e) {
      console.warn('Cloudflare Worker fetch attempt:', e.message);
    }
  }
  return [];
}

async function fetchDuffel(originCode, destCode, departDate) {
  if (!DUFFEL_TOKEN) return [];
  try {
    const res = await fetchWithTimeout('https://api.duffel.com/air/offer_requests?return_offers=true', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DUFFEL_TOKEN}`,
        'Duffel-Version': 'v2',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          slices: [{ origin: originCode, destination: destCode, departure_date: departDate }],
          passengers: [{ type: 'adult' }],
          cabin_class: document.getElementById('cabinClass')?.value || 'economy'
        }
      })
    }, 8000);
    if (!res.ok) return [];
    const json = await res.json();
    const offers = json?.data?.offers || [];
    return offers.slice(0, 6).map((offer, idx) => {
      const slice = offer.slices?.[0];
      const seg = slice?.segments?.[0];
      const lastSeg = slice?.segments?.[slice.segments.length - 1] || seg;
      return {
        id: `df-${idx}`,
        source: 'Duffel',
        airline: offer.owner?.name || 'Duffel Airline',
        code: offer.owner?.iata_code || 'DF',
        from: originCode,
        to: destCode,
        departTime: seg?.departing_at ? seg.departing_at.slice(11, 16) : '—',
        arriveTime: lastSeg?.arriving_at ? lastSeg.arriving_at.slice(11, 16) : '—',
        duration: slice?.duration ? slice.duration.replace('PT', '').toLowerCase() : 'مباشر',
        durationMin: 240,
        stops: (slice?.segments?.length || 1) - 1,
        priceUSD: Math.round(parseFloat(offer.total_amount) || 250),
        badge: 'Duffel Live',
        link: '#'
      };
    });
  } catch (e) {
    console.warn('Duffel fetch:', e.message);
  }
  return [];
}

// ==========================================
// Human-Friendly Airline Names & Airport Lookup
// ==========================================
const airlineNames = {
  AH: 'الخطوط الجوية الجزائرية',
  AF: 'الخطوط الفرنسية (Air France)',
  TK: 'الخطوط التركية (Turkish)',
  EK: 'طيران الإمارات (Emirates)',
  QR: 'الخطوط القطرية (Qatar)',
  SV: 'الخطوط السعودية (Saudia)',
  MS: 'مصر للطيران (EgyptAir)',
  AT: 'الخطوط المغربية (RAM)',
  TU: 'الخطوط التونسية (Tunisair)',
  BJ: 'نوفيلير (Nouvelair)',
  FR: 'رايان إير (Ryanair)',
  TO: 'ترانسافيا (Transavia)',
  W6: 'ويز إير (Wizz Air)',
  VY: 'فويلينغ (Vueling)',
  LH: 'لوفتهانزا (Lufthansa)',
  BA: 'الخطوط البريطانية (British)',
  IB: 'أيبيريا (Iberia)',
  AZ: 'إيتا إيرويز (ITA)',
  EY: 'الاتحاد للطيران (Etihad)',
  FZ: 'فلاي دبي (flydubai)',
  G9: 'العربية للطيران (Air Arabia)',
  RJ: 'الملكية الأردنية (RJ)',
  ME: 'طيران الشرق الأوسط (MEA)',
  WY: 'الطيران العماني (Oman Air)',
  KU: 'الخطوط الكويتية (Kuwait)',
  GF: 'طيران الخليج (Gulf Air)',
  PC: 'بيغاسوس (Pegasus)',
  U2: 'إيزي جيت (easyJet)',
  KL: 'كيه إل إم (KLM)',
  LX: 'الخطوط السويسرية (Swiss)',
  OS: 'الخطوط النمساوية (Austrian)',
  TP: 'تاب البرتغالية (TAP)',
  ZI: 'إيغل أزور (Aigle Azur)',
  '5O': 'إيه إس إل فرنسا (ASL Airlines France)'
};

const airlineNamesEn = {
  AH: 'Air Algérie',
  AF: 'Air France',
  TK: 'Turkish Airlines',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  SV: 'Saudia',
  MS: 'EgyptAir',
  AT: 'Royal Air Maroc',
  TU: 'Tunisair',
  BJ: 'Nouvelair',
  FR: 'Ryanair',
  TO: 'Transavia',
  W6: 'Wizz Air',
  VY: 'Vueling',
  LH: 'Lufthansa',
  BA: 'British Airways',
  IB: 'Iberia',
  AZ: 'ITA Airways',
  EY: 'Etihad Airways',
  FZ: 'flydubai',
  G9: 'Air Arabia',
  RJ: 'Royal Jordanian',
  ME: 'Middle East Airlines',
  WY: 'Oman Air',
  KU: 'Kuwait Airways',
  GF: 'Gulf Air',
  PC: 'Pegasus Airlines',
  U2: 'easyJet',
  KL: 'KLM',
  LX: 'SWISS',
  OS: 'Austrian Airlines',
  TP: 'TAP Air Portugal',
  ZI: 'Aigle Azur',
  '5O': 'ASL Airlines France',
  DL: 'Delta Air Lines',
  UA: 'United Airlines',
  AA: 'American Airlines',
  AC: 'Air Canada',
  NH: 'ANA',
  JL: 'Japan Airlines',
  CX: 'Cathay Pacific',
  SQ: 'Singapore Airlines',
  KE: 'Korean Air',
  TG: 'Thai Airways',
  MH: 'Malaysia Airlines',
  VN: 'Vietnam Airlines',
  SU: 'Aeroflot',
  LO: 'LOT Polish Airlines',
  SK: 'SAS',
  AY: 'Finnair',
  SN: 'Brussels Airlines',
  EI: 'Aer Lingus',
  V7: 'Volotea',
  HV: 'Transavia',
  QS: 'Smartwings',
  NP: 'Nile Air',
  SM: 'Air Cairo',
  XY: 'flynas',
  F3: 'flyadeal',
  '3O': 'Air Arabia Maroc',
  '2B': 'Albawings'
};

const extraAirports = {
  TLM: { flag: '🇩🇿', label: 'تلمسان - الجزائر' },
  GJL: { flag: '🇩🇿', label: 'جيجل - الجزائر' },
  BSK: { flag: '🇩🇿', label: 'بسكرة - الجزائر' },
  BJA: { flag: '🇩🇿', label: 'بجاية - الجزائر' },
  QSF: { flag: '🇩🇿', label: 'سطيف - الجزائر' },
  BLJ: { flag: '🇩🇿', label: 'باتنة - الجزائر' },
  TMR: { flag: '🇩🇿', label: 'تمنراست - الجزائر' },
  TMX: { flag: '🇩🇿', label: 'تيميمون - الجزائر' },
  HME: { flag: '🇩🇿', label: 'حاسي مسعود - الجزائر' },
  GHA: { flag: '🇩🇿', label: 'غرداية - الجزائر' },
  OGX: { flag: '🇩🇿', label: 'ورقلة - الجزائر' },
  OUA: { flag: '🇩🇿', label: 'ورقلة - الجزائر' },
  DJG: { flag: '🇩🇿', label: 'جانت - الجزائر' },
  ELU: { flag: '🇩🇿', label: 'الوادي - الجزائر' },
  TGR: { flag: '🇩🇿', label: 'تقرت - الجزائر' },
  AZR: { flag: '🇩🇿', label: 'أدرار - الجزائر' },
  CBH: { flag: '🇩🇿', label: 'بشار - الجزائر' },
  TIN: { flag: '🇩🇿', label: 'تندوف - الجزائر' },
  INZ: { flag: '🇩🇿', label: 'عين صالح - الجزائر' },
  TEE: { flag: '🇩🇿', label: 'تبسة - الجزائر' },
  VVZ: { flag: '🇩🇿', label: 'إيليزي - الجزائر' },
  LOO: { flag: '🇩🇿', label: 'الأغواط - الجزائر' },
  MUW: { flag: '🇩🇿', label: 'معسكر - الجزائر' },
  CFK: { flag: '🇩🇿', label: 'الشلف - الجزائر' },
  BUJ: { flag: '🇩🇿', label: 'بوسعادة - الجزائر' },
  NCE: { flag: '🇫🇷', label: 'نيس - فرنسا' },
  TLS: { flag: '🇫🇷', label: 'تولوز - فرنسا' },
  BOD: { flag: '🇫🇷', label: 'بوردو - فرنسا' },
  NTE: { flag: '🇫🇷', label: 'نانت - فرنسا' },
  LIL: { flag: '🇫🇷', label: 'ليل - فرنسا' },
  MPL: { flag: '🇫🇷', label: 'مونبلييه - فرنسا' },
  BVA: { flag: '🇫🇷', label: 'باريس بوفيه - فرنسا' },
  SXM: { flag: '🇫🇷', label: 'سانت مارتن' },
  PMI: { flag: '🇪🇸', label: 'بالما دي مايوركا - إسبانيا' },
  AGP: { flag: '🇪🇸', label: 'ملقة - إسبانيا' },
  ALC: { flag: '🇪🇸', label: 'أليكانتي - إسبانيا' },
  VLC: { flag: '🇪🇸', label: 'فالنسيا - إسبانيا' },
  NAP: { flag: '🇮🇹', label: 'نابولي - إيطاليا' },
  VCE: { flag: '🇮🇹', label: 'البندقية - إيطاليا' },
  BLQ: { flag: '🇮🇹', label: 'بولونيا - إيطاليا' },
  BGY: { flag: '🇮🇹', label: 'ميلانو بيرغامو - إيطاليا' },
  DJE: { flag: '🇹🇳', label: 'جربة - تونس' },
  MIR: { flag: '🇹🇳', label: 'المنستير - تونس' },
  TNG: { flag: '🇲🇦', label: 'طنجة - المغرب' },
  AGA: { flag: '🇲🇦', label: 'أكادير - المغرب' },
  FEZ: { flag: '🇲🇦', label: 'فاس - المغرب' },
  // Global City IATA codes returned by Travelpayouts
  PAR: { flag: '🇫🇷', label: 'باريس - فرنسا' },
  LON: { flag: '🇬🇧', label: 'لندن - بريطانيا' },
  MOW: { flag: '🇷🇺', label: 'موسكو - روسيا' },
  NYC: { flag: '🇺🇸', label: 'نيويورك - أمريكا' },
  ROM: { flag: '🇮🇹', label: 'روما - إيطاليا' },
  MIL: { flag: '🇮🇹', label: 'ميلانو - إيطاليا' },
  TYO: { flag: '🇯🇵', label: 'طوكيو - اليابان' },
  BER: { flag: '🇩🇪', label: 'برلين - ألمانيا' },
  STO: { flag: '🇸🇪', label: 'ستوكهولم - السويد' },
  SEL: { flag: '🇰🇷', label: 'سيول - كوريا الجنوبية' },
  BJS: { flag: '🇨🇳', label: 'بكين - الصين' },
  SHA: { flag: '🇨🇳', label: 'شنغهاي - الصين' },
  YMQ: { flag: '🇨🇦', label: 'مونتريال - كندا' },
  YTO: { flag: '🇨🇦', label: 'تورونتو - كندا' },
  CAS: { flag: '🇲🇦', label: 'الدار البيضاء - المغرب' },
  SAO: { flag: '🇧🇷', label: 'ساو باولو - البرازيل' },
  BUE: { flag: '🇦🇷', label: 'بوينس آيرس - الأرجنتين' },
  WAS: { flag: '🇺🇸', label: 'واشنطن - أمريكا' },
  CHI: { flag: '🇺🇸', label: 'شيكاغو - أمريكا' },
  SFO: { flag: '🇺🇸', label: 'سان فرانسيسكو - أمريكا' },
  HKG: { flag: '🇭🇰', label: 'هونغ كونغ' },
  DXB: { flag: '🇦🇪', label: 'دبي - الإمارات' },
  IST: { flag: '🇹🇷', label: 'إسطنبول - تركيا' }
};

const countryTranslations = {
  'الجزائر': { en: 'Algeria', fr: 'Algérie', es: 'Argelia', de: 'Algerien' },
  'المغرب': { en: 'Morocco', fr: 'Maroc', es: 'Marruecos', de: 'Marokko' },
  'تونس': { en: 'Tunisia', fr: 'Tunisie', es: 'Túnez', de: 'Tunesien' },
  'ليبيا': { en: 'Libya', fr: 'Libye', es: 'Libia', de: 'Libyen' },
  'مصر': { en: 'Egypt', fr: 'Égypte', es: 'Egipto', de: 'Ägypten' },
  'السعودية': { en: 'Saudi Arabia', fr: 'Arabie saoudite', es: 'Arabia Saudita', de: 'Saudi-Arabien' },
  'الإمارات': { en: 'UAE', fr: 'Émirats arabes unis', es: 'Emiratos Árabes', de: 'VAE' },
  'قطر': { en: 'Qatar', fr: 'Qatar', es: 'Catar', de: 'Katar' },
  'الكويت': { en: 'Kuwait', fr: 'Koweït', es: 'Kuwait', de: 'Kuwait' },
  'البحرين': { en: 'Bahrain', fr: 'Bahreïn', es: 'Baréin', de: 'Bahrain' },
  'عمان': { en: 'Oman', fr: 'Oman', es: 'Omán', de: 'Oman' },
  'الأردن': { en: 'Jordan', fr: 'Jordanie', es: 'Jordania', de: 'Jordanien' },
  'لبنان': { en: 'Lebanon', fr: 'Liban', es: 'Líbano', de: 'Libanon' },
  'العراق': { en: 'Iraq', fr: 'Irak', es: 'Irak', de: 'Irak' },
  'موريتانيا': { en: 'Mauritania', fr: 'Mauritanie', es: 'Mauritania', de: 'Mauretanien' },
  'السودان': { en: 'Sudan', fr: 'Soudan', es: 'Sudán', de: 'Sudan' },
  'فرنسا': { en: 'France', fr: 'France', es: 'Francia', de: 'Frankreich' },
  'تركيا': { en: 'Turkey', fr: 'Turquie', es: 'Turquía', de: 'Türkei' },
  'بريطانيا': { en: 'United Kingdom', fr: 'Royaume-Uni', es: 'Reino Unido', de: 'Vereinigtes Königreich' },
  'إسبانيا': { en: 'Spain', fr: 'Espagne', es: 'España', de: 'Spanien' },
  'إيطاليا': { en: 'Italy', fr: 'Italie', es: 'Italia', de: 'Italien' },
  'ألمانيا': { en: 'Germany', fr: 'Allemagne', es: 'Alemania', de: 'Deutschland' },
  'هولندا': { en: 'Netherlands', fr: 'Pays-Bas', es: 'Países Bajos', de: 'Niederlande' },
  'بلجيكا': { en: 'Belgium', fr: 'Belgique', es: 'Bélgica', de: 'Belgien' },
  'سويسرا': { en: 'Switzerland', fr: 'Suisse', es: 'Suiza', de: 'Schweiz' },
  'النمسا': { en: 'Austria', fr: 'Autriche', es: 'Austria', de: 'Österreich' },
  'البرتغال': { en: 'Portugal', fr: 'Portugal', es: 'Portugal', de: 'Portugal' },
  'اليونان': { en: 'Greece', fr: 'Grèce', es: 'Grecia', de: 'Griechenland' },
  'بولندا': { en: 'Poland', fr: 'Pologne', es: 'Polonia', de: 'Polen' },
  'التشيك': { en: 'Czech Republic', fr: 'Tchéquie', es: 'República Checa', de: 'Tschechien' },
  'المجر': { en: 'Hungary', fr: 'Hongrie', es: 'Hungría', de: 'Ungarn' },
  'السويد': { en: 'Sweden', fr: 'Suède', es: 'Suecia', de: 'Schweden' },
  'النرويج': { en: 'Norway', fr: 'Norvège', es: 'Noruega', de: 'Norwegen' },
  'الدنمارك': { en: 'Denmark', fr: 'Danemark', es: 'Dinamarca', de: 'Dänemark' },
  'فنلندا': { en: 'Finland', fr: 'Finlande', es: 'Finlandia', de: 'Finnland' },
  'أيرلندا': { en: 'Ireland', fr: 'Irlande', es: 'Irlanda', de: 'Irland' },
  'روسيا': { en: 'Russia', fr: 'Russie', es: 'Rusia', de: 'Russland' },
  'رومانيا': { en: 'Romania', fr: 'Roumanie', es: 'Rumania', de: 'Rumänien' },
  'اليابان': { en: 'Japan', fr: 'Japon', es: 'Japón', de: 'Japan' },
  'كوريا الجنوبية': { en: 'South Korea', fr: 'Corée du Sud', es: 'Corea del Sur', de: 'Südkorea' },
  'الصين': { en: 'China', fr: 'Chine', es: 'China', de: 'China' },
  'ماليزيا': { en: 'Malaysia', fr: 'Malaisie', es: 'Malasia', de: 'Malaysia' },
  'سنغافورة': { en: 'Singapore', fr: 'Singapour', es: 'Singapur', de: 'Singapur' },
  'تايلاند': { en: 'Thailand', fr: 'Thaïlande', es: 'Tailandia', de: 'Thailand' },
  'إندونيسيا': { en: 'Indonesia', fr: 'Indonésie', es: 'Indonesia', de: 'Indonesien' },
  'الهند': { en: 'India', fr: 'Inde', es: 'India', de: 'Indien' },
  'باكستان': { en: 'Pakistan', fr: 'Pakistan', es: 'Pakistán', de: 'Pakistan' },
  'الفلبين': { en: 'Philippines', fr: 'Philippines', es: 'Filipinas', de: 'Philippinen' },
  'فيتنام': { en: 'Vietnam', fr: 'Viêt Nam', es: 'Vietnam', de: 'Vietnam' },
  'أذربيجان': { en: 'Azerbaijan', fr: 'Azerbaïdjan', es: 'Azerbaiyán', de: 'Aserbaidschan' },
  'جورجيا': { en: 'Georgia', fr: 'Géorgie', es: 'Georgia', de: 'Georgien' },
  'المالديف': { en: 'Maldives', fr: 'Maldives', es: 'Maldivas', de: 'Malediven' },
  'أمريكا': { en: 'United States', fr: 'États-Unis', es: 'Estados Unidos', de: 'USA' },
  'كندا': { en: 'Canada', fr: 'Canada', es: 'Canadá', de: 'Kanada' },
  'البرازيل': { en: 'Brazil', fr: 'Brésil', es: 'Brasil', de: 'Brasilien' },
  'المكسيك': { en: 'Mexico', fr: 'Mexique', es: 'México', de: 'Mexiko' },
  'الأرجنتين': { en: 'Argentina', fr: 'Argentine', es: 'Argentina', de: 'Argentinien' },
  'كولومبيا': { en: 'Colombia', fr: 'Colombie', es: 'Colombia', de: 'Kolumbien' },
  'أستراليا': { en: 'Australia', fr: 'Australie', es: 'Australia', de: 'Australien' },
  'نيوزيلندا': { en: 'New Zealand', fr: 'Nouvelle-Zélande', es: 'Nueva Zelanda', de: 'Neuseeland' },
  'جنوب أفريقيا': { en: 'South Africa', fr: 'Afrique du Sud', es: 'Sudáfrica', de: 'Südafrika' },
  'نيجيريا': { en: 'Nigeria', fr: 'Nigeria', es: 'Nigeria', de: 'Nigeria' },
  'كينيا': { en: 'Kenya', fr: 'Kenya', es: 'Kenia', de: 'Kenia' },
  'السنغال': { en: 'Senegal', fr: 'Sénégal', es: 'Senegal', de: 'Senegal' },
  'إثيوبيا': { en: 'Ethiopia', fr: 'Éthiopie', es: 'Etiopía', de: 'Äthiopien' },
  'هونغ كونغ': { en: 'Hong Kong', fr: 'Hong Kong', es: 'Hong Kong', de: 'Hongkong' },
  'تايوان': { en: 'Taiwan', fr: 'Taïwan', es: 'Taiwán', de: 'Taiwan' },
  'قبرص': { en: 'Cyprus', fr: 'Chypre', es: 'Chipre', de: 'Zypern' },
  'مالطا': { en: 'Malta', fr: 'Malte', es: 'Malta', de: 'Malta' },
  'كرواتيا': { en: 'Croatia', fr: 'Croatie', es: 'Croacia', de: 'Kroatien' },
  'صربيا': { en: 'Serbia', fr: 'Serbie', es: 'Serbia', de: 'Serbien' },
  'بلغاريا': { en: 'Bulgaria', fr: 'Bulgarie', es: 'Bulgaria', de: 'Bulgarien' },
  'أرمينيا': { en: 'Armenia', fr: 'Arménie', es: 'Armenia', de: 'Armenien' },
  'كازاخستان': { en: 'Kazakhstan', fr: 'Kazakhstan', es: 'Kazajistán', de: 'Kasachstan' },
  'أوزبكستان': { en: 'Uzbekistan', fr: 'Ouzbékistan', es: 'Uzbekistán', de: 'Usbekistan' },
  'سريلانكا': { en: 'Sri Lanka', fr: 'Sri Lanka', es: 'Sri Lanka', de: 'Sri Lanka' },
  'نيبال': { en: 'Nepal', fr: 'Népal', es: 'Nepal', de: 'Nepal' },
  'بنغلاديش': { en: 'Bangladesh', fr: 'Bangladesh', es: 'Bangladés', de: 'Bangladesch' },
  'بيرو': { en: 'Peru', fr: 'Pérou', es: 'Perú', de: 'Peru' },
  'تشيلي': { en: 'Chile', fr: 'Chili', es: 'Chile', de: 'Chile' },
  'الدومينيكان': { en: 'Dominican Republic', fr: 'République dominicaine', es: 'República Dominicana', de: 'Dominikanische Republik' },
  'موريشيوس': { en: 'Mauritius', fr: 'Maurice', es: 'Mauricio', de: 'Mauritius' },
  'تنزانيا': { en: 'Tanzania', fr: 'Tanzanie', es: 'Tanzania', de: 'Tansania' },
  'غانا': { en: 'Ghana', fr: 'Ghana', es: 'Ghana', de: 'Ghana' }
};

const airportNamesIntl = {
  ALG: 'Houari Boumediene Intl - Algiers', ORN: 'Ahmed Ben Bella Intl - Oran',
  CZL: 'Mohamed Boudiaf Intl - Constantine', AAE: 'Rabah Bitat Intl - Annaba',
  TLM: 'Zenata Intl - Tlemcen', CMN: 'Mohammed V Intl - Casablanca',
  RAK: 'Marrakesh Menara Intl', TUN: 'Tunis-Carthage Intl',
  MJI: 'Mitiga Intl - Tripoli', CAI: 'Cairo Intl',
  HBE: 'Borg El Arab Intl - Alexandria', SSH: 'Sharm El Sheikh Intl',
  RUH: 'King Khalid Intl - Riyadh', JED: 'King Abdulaziz Intl - Jeddah',
  DMM: 'King Fahd Intl - Dammam', DXB: 'Dubai Intl',
  AUH: 'Zayed Intl - Abu Dhabi', SHJ: 'Sharjah Intl',
  DOH: 'Hamad Intl - Doha', KWI: 'Kuwait Intl',
  BAH: 'Bahrain Intl', MCT: 'Muscat Intl',
  AMM: 'Queen Alia Intl - Amman', BEY: 'Rafic Hariri Intl - Beirut',
  BGW: 'Baghdad Intl', NKC: 'Nouakchott Intl', PZU: 'Port Sudan Intl',
  CDG: 'Paris Charles de Gaulle Intl', ORY: 'Paris Orly Intl',
  LYS: 'Lyon-Saint Exupéry Intl', MRS: 'Marseille Provence Intl',
  IST: 'Istanbul Intl', SAW: 'Sabiha Gökçen Intl - Istanbul', AYT: 'Antalya Intl',
  LHR: 'London Heathrow Intl', LGW: 'London Gatwick Intl',
  MAD: 'Madrid Barajas Intl', BCN: 'Barcelona El Prat Intl',
  FCO: 'Rome Fiumicino Intl', MXP: 'Milan Malpensa Intl',
  FRA: 'Frankfurt Intl', MUC: 'Munich Intl', AMS: 'Amsterdam Schiphol Intl',
  BRU: 'Brussels Intl', ZRH: 'Zurich Intl', GVA: 'Geneva Intl',
  VIE: 'Vienna Intl', LIS: 'Lisbon Intl', ATH: 'Athens Intl',
  WAW: 'Warsaw Chopin Intl', PRG: 'Prague Intl', BUD: 'Budapest Intl',
  ARN: 'Stockholm Arlanda Intl', OSL: 'Oslo Intl', CPH: 'Copenhagen Intl',
  HEL: 'Helsinki Intl', DUB: 'Dublin Intl', SVO: 'Sheremetyevo Intl - Moscow',
  OTP: 'Bucharest Intl', HND: 'Tokyo Haneda Intl', ICN: 'Incheon Intl - Seoul',
  PEK: 'Beijing Capital Intl', PVG: 'Shanghai Pudong Intl', KUL: 'Kuala Lumpur Intl',
  SIN: 'Changi Intl - Singapore', BKK: 'Suvarnabhumi Intl - Bangkok',
  DPS: 'Bali Ngurah Rai Intl', DEL: 'Indira Gandhi Intl - New Delhi',
  ISB: 'Islamabad Intl', MNL: 'Manila Intl', SGN: 'Tan Son Nhat - Ho Chi Minh City',
  GYD: 'Heydar Aliyev Intl - Baku', TBS: 'Tbilisi Intl', MLE: 'Velana Intl - Malé',
  JFK: 'John F. Kennedy Intl - New York', LAX: 'Los Angeles Intl', MIA: 'Miami Intl',
  YUL: 'Montreal Trudeau Intl', YYZ: 'Toronto Pearson Intl',
  GRU: 'Guarulhos Intl - São Paulo', MEX: 'Mexico City Intl',
  EZE: 'Ezeiza Intl - Buenos Aires', BOG: 'El Dorado Intl - Bogotá',
  SYD: 'Sydney Intl', AKL: 'Auckland Intl', JNB: 'O.R. Tambo - Johannesburg',
  LOS: 'Murtala Muhammed Intl - Lagos', NBO: 'Jomo Kenyatta - Nairobi',
  DSS: 'Blaise Diagne - Dakar', ADD: 'Bole Intl - Addis Ababa',
  BJA: 'Abane Ramdane Intl - Bejaia', QSF: '8 Mai 1945 Intl - Setif', BSK: 'Mohamed Khider Intl - Biskra',
  GJL: 'Ferhat Abbas Intl - Jijel', BLJ: 'Mostefa Ben Boulaid Intl - Batna',
  TMR: 'Aguenar Intl - Tamanrasset', HME: 'Oued Irara Intl - Hassi Messaoud',
  TNG: 'Tangier Ibn Battouta Intl', AGA: 'Agadir Al Massira Intl', FEZ: 'Fès–Saïs Intl',
  RBA: 'Rabat–Salé Intl', OUD: 'Oujda Angads Intl',
  MIR: 'Monastir Habib Bourguiba Intl', DJE: 'Djerba–Zarzis Intl', NBE: 'Enfidha–Hammamet Intl',
  MED: 'Prince Mohammad bin Abdulaziz Intl - Madinah', AHB: 'Abha Intl',
  NCE: 'Nice Côte d’Azur Intl', TLS: 'Toulouse–Blagnac Intl', BOD: 'Bordeaux–Mérignac Intl', NTE: 'Nantes Atlantique Intl',
  ESB: 'Ankara Esenboğa Intl', ADB: 'Izmir Adnan Menderes Intl', TZX: 'Trabzon Intl', BJV: 'Milas–Bodrum Intl',
  MAN: 'Manchester Intl', STN: 'London Stansted Intl', LTN: 'London Luton Intl', BHX: 'Birmingham Intl', EDI: 'Edinburgh Intl',
  AGP: 'Málaga-Costa del Sol Intl', PMI: 'Palma de Mallorca Intl', ALC: 'Alicante–Elche Intl', VLC: 'Valencia Intl',
  VCE: 'Venice Marco Polo Intl', NAP: 'Naples Intl', BLQ: 'Bologna Guglielmo Marconi Intl', BGY: 'Milan Bergamo Intl',
  BER: 'Berlin Brandenburg Intl', DUS: 'Düsseldorf Intl', HAM: 'Hamburg Intl', STR: 'Stuttgart Intl',
  ORD: 'Chicago O’Hare Intl', ATL: 'Atlanta Hartsfield-Jackson Intl', SFO: 'San Francisco Intl',
  IAD: 'Washington Dulles Intl', BOS: 'Boston Logan Intl', YVR: 'Vancouver Intl', YYC: 'Calgary Intl',
  HKG: 'Hong Kong Intl', TPE: 'Taiwan Taoyuan Intl - Taipei', LCA: 'Larnaca Intl', MLA: 'Malta Intl',
  ZAG: 'Zagreb Intl', DBV: 'Dubrovnik Intl', BEG: 'Belgrade Nikola Tesla Intl', SOF: 'Sofia Intl',
  EVN: 'Zvartnots Intl - Yerevan', ALA: 'Almaty Intl', TAS: 'Tashkent Intl',
  CMB: 'Bandaranaike Intl - Colombo', KTM: 'Tribhuvan Intl - Kathmandu', DAC: 'Hazrat Shahjalal Intl - Dhaka',
  LIM: 'Jorge Chávez Intl - Lima', SCL: 'Arturo Merino Benítez Intl - Santiago',
  PUJ: 'Punta Cana Intl', MRU: 'Sir Seewoosagur Ramgoolam Intl', ZNZ: 'Abeid Amani Karume Intl - Zanzibar', ACC: 'Kotoka Intl - Accra'
};

function getCountryLabel(arCountry, lang = currentLang) {
  if (lang === 'ar') return arCountry;
  return countryTranslations[arCountry]?.[lang] || countryTranslations[arCountry]?.en || arCountry;
}

function getAirportNameLabel(airportObj, lang = currentLang) {
  if (lang === 'ar') return airportObj.name;
  return airportNamesIntl[airportObj.code] || `${airportObj.code} Intl`;
}

function findCountryKey(displayVal) {
  const clean = (displayVal || '').trim().toLowerCase();
  if (!clean) return '';
  for (const [arKey, map] of Object.entries(countryTranslations)) {
    if (arKey.toLowerCase() === clean) return arKey;
    if (Object.values(map).some(v => v.toLowerCase() === clean)) return arKey;
  }
  return displayVal;
}

const dynStrings = {
  ar: {
    emptyPrompt: 'اختر دولة ومطار المغادرة والوجهة، ثم اضغط <strong>"ابحث عن أرخص سعر"</strong>.',
    corsTitle: (r) => `عرض الأسعار الحقيقية المباشرة (${r})`,
    corsDesc: 'المتصفح حظر جلب البيانات المباشر من Travelpayouts بسبب قيود CORS. يمكنك عرض جميع الرحلات الحقيقية الآن بضغطة واحدة عبر الشريك المعتمد (مع تسجيل عمولة SkySnatch تلقائياً).',
    corsBtn: 'اعرض أرخص الرحلات الحقيقية الآن',
    anywhereFrom: (o) => `من ${o} إلى أرخص وجهة في العالم`,
    anywhereLabel: 'كل العالم (أرخص وجهة)',
    searchingAnywhere: (o) => `جاري البحث عن أرخص الوجهات في العالم انطلاقاً من ${o}...`,
    searchingRoute: (o, d) => `جاري البحث المباشر (${o} ✈ ${d})...`,
    foundAnywhere: (n, o) => `تم العثور على ${n} وجهة رخيصة انطلاقاً من ${o}`,
    foundRoute: (n, o, d) => `تم العثور على ${n} رحلة حقيقية (${o} ✈ ${d})`,
    readyRoute: (o, d) => `جاهز لعرض أرخص الأسعار الحقيقية (${o}${d ? ` ✈ ${d}` : ' ✈ كل العالم'}).`,
    direct: 'مباشر',
    stops: (n) => `توقف ${n}`,
    bookNow: 'احجز الآن',
    airlineFallback: 'شركة طيران',
    airportFallback: 'مطار دولي',
    durationFallback: 'رحلة جوية',
    intlAirports: 'مطارات دولية',
    noCountry: 'لا توجد دولة مطابقة',
    selectAirport: 'اختر المطار الدولي',
    fmtDur: (h, m) => h === 0 ? `${m} دقيقة` : m === 0 ? `${h} ساعة` : `${h}س ${m}د`
  },
  en: {
    emptyPrompt: 'Select departure country, airport, and destination, then click <strong>"Find Cheapest Price"</strong>.',
    corsTitle: (r) => `View Live Real Prices (${r})`,
    corsDesc: 'Your browser blocked direct fetching from Travelpayouts due to CORS restrictions. You can view all live real flights now in one click via our trusted partner.',
    corsBtn: 'View Cheapest Live Flights Now',
    anywhereFrom: (o) => `From ${o} to the cheapest destination worldwide`,
    anywhereLabel: 'Anywhere (Cheapest Destination)',
    searchingAnywhere: (o) => `Searching for the cheapest destinations worldwide from ${o}...`,
    searchingRoute: (o, d) => `Live searching (${o} ✈ ${d})...`,
    foundAnywhere: (n, o) => `Found ${n} cheap destinations departing from ${o}`,
    foundRoute: (n, o, d) => `Found ${n} real flights (${o} ✈ ${d})`,
    readyRoute: (o, d) => `Ready to display the cheapest real prices (${o}${d ? ` ✈ ${d}` : ' ✈ Anywhere'}).`,
    direct: 'Direct',
    stops: (n) => `${n} stop${n > 1 ? 's' : ''}`,
    bookNow: 'Book Now',
    airlineFallback: 'Airline',
    airportFallback: 'International Airport',
    durationFallback: 'Flight',
    intlAirports: 'International airports',
    noCountry: 'No matching country',
    selectAirport: 'Select international airport',
    fmtDur: (h, m) => h === 0 ? `${m} min` : m === 0 ? `${h}h` : `${h}h ${m}m`
  },
  fr: {
    emptyPrompt: 'Choisissez le pays, l’aéroport de départ et la destination, puis cliquez sur <strong>"Trouver le meilleur prix"</strong>.',
    corsTitle: (r) => `Voir les vrais prix en direct (${r})`,
    corsDesc: 'Le navigateur a bloqué le chargement direct depuis Travelpayouts (CORS). Consultez tous les vrais vols en un clic via notre partenaire de confiance.',
    corsBtn: 'Voir les vols les moins chers',
    anywhereFrom: (o) => `De ${o} vers la destination la moins chère`,
    anywhereLabel: 'Partout (Moins cher)',
    searchingAnywhere: (o) => `Recherche des destinations les moins chères depuis ${o}...`,
    searchingRoute: (o, d) => `Recherche en direct (${o} ✈ ${d})...`,
    foundAnywhere: (n, o) => `${n} destinations pas chères trouvées depuis ${o}`,
    foundRoute: (n, o, d) => `${n} vols réels trouvés (${o} ✈ ${d})`,
    readyRoute: (o, d) => `Prêt à afficher les vrais prix les moins chers (${o}${d ? ` ✈ ${d}` : ' ✈ Partout'}).`,
    direct: 'Direct',
    stops: (n) => `${n} escale${n > 1 ? 's' : ''}`,
    bookNow: 'Réserver',
    airlineFallback: 'Compagnie aérienne',
    airportFallback: 'Aéroport international',
    durationFallback: 'Vol',
    intlAirports: 'Aéroports internationaux',
    noCountry: 'Aucun pays trouvé',
    selectAirport: 'Choisir l’aéroport international',
    fmtDur: (h, m) => h === 0 ? `${m} min` : m === 0 ? `${h}h` : `${h}h ${m}m`
  },
  es: {
    emptyPrompt: 'Selecciona país, aeropuerto de salida y destino, luego pulsa <strong>"Buscar precio más barato"</strong>.',
    corsTitle: (r) => `Ver precios reales en vivo (${r})`,
    corsDesc: 'El navegador bloqueó la carga directa desde Travelpayouts (CORS). Consulta todos los vuelos reales en un clic a través de nuestro socio de confianza.',
    corsBtn: 'Ver vuelos más baratos ahora',
    anywhereFrom: (o) => `Desde ${o} al destino más barato del mundo`,
    anywhereLabel: 'Todo el mundo (Más barato)',
    searchingAnywhere: (o) => `Buscando los destinos más baratos desde ${o}...`,
    searchingRoute: (o, d) => `Buscando en vivo (${o} ✈ ${d})...`,
    foundAnywhere: (n, o) => `Se encontraron ${n} destinos baratos desde ${o}`,
    foundRoute: (n, o, d) => `Se encontraron ${n} vuelos reales (${o} ✈ ${d})`,
    readyRoute: (o, d) => `Listo para mostrar los precios reales más baratos (${o}${d ? ` ✈ ${d}` : ' ✈ Todo el mundo'}).`,
    direct: 'Directo',
    stops: (n) => `${n} escala${n > 1 ? 's' : ''}`,
    bookNow: 'Reservar',
    airlineFallback: 'Aerolínea',
    airportFallback: 'Aeropuerto internacional',
    durationFallback: 'Vuelo',
    intlAirports: 'Aeropuertos internacionales',
    noCountry: 'No se encontró el país',
    selectAirport: 'Seleccionar aeropuerto internacional',
    fmtDur: (h, m) => h === 0 ? `${m} min` : m === 0 ? `${h}h` : `${h}h ${m}m`
  },
  de: {
    emptyPrompt: 'Wählen Sie Abflugland, Flughafen und Ziel und klicken Sie dann auf <strong>"Günstigsten Preis finden"</strong>.',
    corsTitle: (r) => `Echte Live-Preise anzeigen (${r})`,
    corsDesc: 'Der Browser hat den direkten Abruf von Travelpayouts blockiert (CORS). Sehen Sie alle echten Flüge mit einem Klick bei unserem Partner.',
    corsBtn: 'Günstigste Flüge jetzt ansehen',
    anywhereFrom: (o) => `Von ${o} zum günstigsten Ziel weltweit`,
    anywhereLabel: 'Weltweit (Günstigstes Ziel)',
    searchingAnywhere: (o) => `Suche nach den günstigsten Zielen weltweit ab ${o}...`,
    searchingRoute: (o, d) => `Live-Suche (${o} ✈ ${d})...`,
    foundAnywhere: (n, o) => `${n} günstige Ziele ab ${o} gefunden`,
    foundRoute: (n, o, d) => `${n} echte Flüge gefunden (${o} ✈ ${d})`,
    readyRoute: (o, d) => `Bereit für die günstigsten echten Preise (${o}${d ? ` ✈ ${d}` : ' ✈ Weltweit'}).`,
    direct: 'Direkt',
    stops: (n) => `${n} Stopp${n > 1 ? 's' : ''}`,
    bookNow: 'Jetzt buchen',
    airlineFallback: 'Fluggesellschaft',
    airportFallback: 'Internationaler Flughafen',
    durationFallback: 'Flug',
    intlAirports: 'Internationale Flughäfen',
    noCountry: 'Kein Land gefunden',
    selectAirport: 'Flughafen wählen',
    fmtDur: (h, m) => h === 0 ? `${m} Min.` : m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`
  }
};

function getDyn() {
  return dynStrings[currentLang] || dynStrings.ar;
}

function getAirportDisplay(code) {
  const upper = (code || '').toUpperCase();
  const found = worldAirports.find(a => a.code === upper);
  if (found) {
    if (currentLang === 'ar') {
      const cityPart = found.name.includes(' - ') ? found.name.split(' - ').pop() : found.country;
      const label = cityPart === found.country ? found.country : `${cityPart} - ${found.country}`;
      return { flag: found.flag, code: upper, label };
    }
    const cLabel = getCountryLabel(found.country, currentLang);
    const intl = airportNamesIntl[upper] || upper;
    const cityPart = intl.includes(' - ') ? intl.split(' - ').pop() : cLabel;
    const label = cityPart === cLabel ? cLabel : `${cityPart} - ${cLabel}`;
    return { flag: found.flag, code: upper, label };
  }
  if (extraAirports[upper]) {
    return {
      flag: extraAirports[upper].flag,
      code: upper,
      label: currentLang === 'ar' ? extraAirports[upper].label : upper
    };
  }
  return { flag: '🌍', code: upper || '—', label: getDyn().airportFallback };
}

function getAirlineDisplay(code, fallback) {
  const upper = (code || '').toUpperCase();
  if (currentLang === 'ar') return airlineNames[upper] || airlineNamesEn[upper] || fallback || upper || getDyn().airlineFallback;
  return airlineNamesEn[upper] || fallback || upper || getDyn().airlineFallback;
}

function formatDurationAr(durationMin, fallback) {
  const d = getDyn();
  if (!durationMin) return fallback || d.durationFallback;
  const h = Math.floor(durationMin / 60);
  const m = durationMin % 60;
  return d.fmtDur(h, m);
}

function renderFlights(list, lastOrigin = 'ALG', lastDest = '') {
  const container = document.getElementById('flightsContainer');
  if (!container) return;
  const d = getDyn();
  if (!list.length) {
    const isInitial = !lastFetchedFlights._searched;
    if (isInitial) {
      container.innerHTML = `<div class="flight-card-3d"><p>${d.emptyPrompt}</p></div>`;
      return;
    }
    const routeText = lastDest ? `${lastOrigin} ✈ ${lastDest}` : d.anywhereFrom(lastOrigin);
    const aviasalesUrl = lastDest
      ? `https://www.aviasales.com/search/${lastOrigin}${lastDest}1?marker=${TP_MARKER}`
      : `https://www.aviasales.com/?marker=${TP_MARKER}`;
    container.innerHTML = `
      <div class="flight-card-3d" style="display:grid;gap:0.9rem;text-align:center;justify-items:center;padding:1.75rem;">
        <div style="font-size:1.05rem;font-weight:800;color:var(--text-primary);">${d.corsTitle(routeText)}</div>
        <p style="color:var(--text-secondary);max-width:520px;margin:0;line-height:1.6;">
          ${d.corsDesc}
        </p>
        <a href="${aviasalesUrl}" target="_blank" rel="noopener" class="book-btn" style="text-decoration:none;display:inline-flex;align-items:center;gap:0.5rem;">
          <i data-lucide="external-link"></i>
          <span>${d.corsBtn}</span>
        </a>
      </div>`;
    lucide.createIcons();
    return;
  }

  let sorted = [...list];
  if (currentSort === 'cheapest') sorted.sort((a, b) => a.priceUSD - b.priceUSD);
  else if (currentSort === 'fastest') sorted.sort((a, b) => a.durationMin - b.durationMin);
  else if (currentSort === 'direct') sorted = sorted.filter(f => f.stops === 0);

  const passengerCount = Math.max(1, parseInt(document.getElementById('passengerCount')?.value || '1', 10));

  container.innerHTML = sorted.map(f => {
    const fromInfo = getAirportDisplay(f.from);
    const toInfo = getAirportDisplay(f.to);
    const airlineTitle = getAirlineDisplay(f.code, f.airline);
    const durationText = formatDurationAr(f.durationMin, f.duration);
    const logoUrl = `https://pics.avs.io/120/120/${encodeURIComponent(f.code || 'TP')}.png`;

    const checkoutParams = new URLSearchParams({
      airline: airlineTitle,
      code: f.code,
      from: f.from,
      to: f.to,
      time: f.departTime,
      arriveTime: f.arriveTime || '',
      duration: durationText,
      stops: String(f.stops),
      priceUSD: String(f.priceUSD),
      source: f.source,
      link: f.link || '',
      offerId: f.offerId || '',
      passengers: String(passengerCount),
      lang: currentLang
    });
    return `
    <div class="flight-card-3d flight-card-pro">
      <div class="airline-info">
        <div class="airline-logo airline-logo-img">
          <img src="${logoUrl}" alt="${airlineTitle}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" />
          <span class="airline-fallback" style="display:none;">${f.code}</span>
        </div>
        <div>
          <div class="airline-name">${airlineTitle}</div>
          <span class="flight-badge">${(() => {
            const bMap = {
              ar: { cheapest: 'أرخص سعر حقيقي', live: 'سعر مباشر' },
              en: { cheapest: 'Cheapest live price', live: 'Live price' },
              fr: { cheapest: 'Meilleur prix réel', live: 'Prix en direct' },
              es: { cheapest: 'Mejor precio real', live: 'Precio en directo' },
              de: { cheapest: 'Günstigster Live-Preis', live: 'Live-Preis' }
            };
            const lm = bMap[currentLang] || bMap.ar;
            return f.badgeKey ? (lm[f.badgeKey] || f.badge) : f.badge;
          })()} • ${f.code}</span>
        </div>
      </div>
      <div class="route-timeline route-timeline-pro">
        <div class="time-point airport-point">
          <div class="airport-flag">${fromInfo.flag}</div>
          <div class="code">${fromInfo.code}</div>
          <div class="airport-country">(${fromInfo.label})</div>
          <div class="time airport-time">${f.departTime}</div>
        </div>
        <div class="flight-path flight-path-pro">
          <span class="duration">${durationText}</span>
          <div class="path-line path-line-pro"><i data-lucide="plane"></i></div>
          <span class="stops-label">${f.stops === 0 ? d.direct : d.stops(f.stops)}</span>
        </div>
        <div class="time-point airport-point">
          <div class="airport-flag">${toInfo.flag}</div>
          <div class="code">${toInfo.code}</div>
          <div class="airport-country">(${toInfo.label})</div>
          <div class="time airport-time">${f.arriveTime}</div>
        </div>
      </div>
      <div class="price-action">
        <div class="price-tag">${formatPrice(f.priceUSD)}</div>
        <a href="checkout.html?${checkoutParams.toString()}" class="book-btn" style="text-decoration:none;">${d.bookNow}</a>
      </div>
    </div>
  `;
  }).join('');
  lucide.createIcons();
}

// ==========================================
// Search Form & Controls
// ==========================================
const today = new Date();
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);
const twoWeeks = new Date(today);
twoWeeks.setDate(today.getDate() + 14);
if (document.getElementById('departDate')) document.getElementById('departDate').valueAsDate = nextWeek;
if (document.getElementById('returnDate')) document.getElementById('returnDate').valueAsDate = twoWeeks;

document.getElementById('swapAirports')?.addEventListener('click', () => {
  const o = document.getElementById('originInput');
  const d = document.getElementById('destInput');
  [o.value, d.value] = [d.value, o.value];
  populateAirportsForCountry(o.value, 'originAirportSelect');
  populateAirportsForCountry(d.value, 'destAirportSelect');
});

document.getElementById('currencySelect')?.addEventListener('change', (e) => {
  currentCurrency = e.target.value;
  renderFlights(lastFetchedFlights);
});

document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSort = btn.dataset.sort;
    renderFlights(lastFetchedFlights);
  });
});

// ==========================================
// Background Slideshow (Reliable Pexels/Unsplash)
// ==========================================
const bgDestinations = [
  'https://images.pexels.com/photos/3787839/pexels-photo-3787839.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/1549326/pexels-photo-1549326.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=1600'
];

function initBackgroundSlideshow() {
  const slideA = document.getElementById('bgSlideA');
  const slideB = document.getElementById('bgSlideB');
  if (!slideA || !slideB) return;

  let idx = 0;
  let showA = true;
  slideA.style.backgroundImage = `url('${bgDestinations[0]}')`;

  setInterval(() => {
    idx = (idx + 1) % bgDestinations.length;
    if (showA) {
      slideB.style.backgroundImage = `url('${bgDestinations[idx]}')`;
      slideB.classList.add('active');
      slideA.classList.remove('active');
    } else {
      slideA.style.backgroundImage = `url('${bgDestinations[idx]}')`;
      slideA.classList.add('active');
      slideB.classList.remove('active');
    }
    showA = !showA;
  }, 6000);
}
initBackgroundSlideshow();

// ==========================================
// Google-Compliant Legal Pages Modal (SKYSIDOU)
// ==========================================
const legalContent = {
  ar: {
    privacy: {
      title: 'سياسة الخصوصية',
      body: `<p><strong>الجهة المالكة:</strong> SKYSIDOU — الجزائر</p><p>نحن في <strong>SkySnatch</strong> نحترم خصوصية زوارنا ولا نجمع أي بيانات بنكية. نستخدم ملفات تعريف الارتباط لتحسين تجربة البحث وعرض إعلانات متوافقة مع Google.</p><p>للتواصل: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    },
    terms: {
      title: 'شروط الاستخدام',
      body: `<p>يعمل موقع <strong>SkySnatch</strong> كمحرك بحث لمقارنة أسعار تذاكر الطيران الحقيقية عبر Travelpayouts و Duffel. جميع الحقوق محفوظة لـ <strong>SKYSIDOU</strong> © 2026.</p>`
    },
    disclaimer: {
      title: 'إخلاء المسؤولية',
      body: `<p>تتم عمليات الحجز والدفع حصرياً عبر شركات الطيران ومزودي السفر المعتمدين. إدارة <strong>SKYSIDOU</strong> غير مسؤولة عن تغييرات مواعيد الرحلات.</p>`
    },
    about: {
      title: 'من نحن واتصل بنا',
      body: `<p><strong>SkySnatch</strong> منصة عالمية للبحث عن أرخص تذاكر الطيران.</p><p><strong>المطور:</strong> SKYSIDOU — الجزائر</p><p><strong>البريد الإلكتروني:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    }
  },
  en: {
    privacy: {
      title: 'Privacy Policy',
      body: `<p><strong>Owner:</strong> SKYSIDOU — Algeria</p><p>At <strong>SkySnatch</strong>, we respect your privacy and never collect banking details. We use cookies to improve search experience and display Google-compliant ads.</p><p>Contact: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    },
    terms: {
      title: 'Terms of Service',
      body: `<p><strong>SkySnatch</strong> operates as a flight metasearch engine comparing real ticket prices via Travelpayouts and Duffel. All rights reserved to <strong>SKYSIDOU</strong> © 2026.</p>`
    },
    disclaimer: {
      title: 'Disclaimer',
      body: `<p>Bookings and payments are processed exclusively by airlines and trusted travel providers. <strong>SKYSIDOU</strong> is not responsible for airline schedule changes.</p>`
    },
    about: {
      title: 'About & Contact',
      body: `<p><strong>SkySnatch</strong> is a global platform for finding the cheapest flights.</p><p><strong>Developer:</strong> SKYSIDOU — Algeria</p><p><strong>Email:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    }
  },
  fr: {
    privacy: {
      title: 'Politique de confidentialité',
      body: `<p><strong>Propriétaire :</strong> SKYSIDOU — Algérie</p><p>Chez <strong>SkySnatch</strong>, nous respectons votre vie privée et ne collectons aucune donnée bancaire.</p><p>Contact : <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    },
    terms: {
      title: 'Conditions d’utilisation',
      body: `<p><strong>SkySnatch</strong> est un comparateur de vols en temps réel via Travelpayouts et Duffel. Tous droits réservés à <strong>SKYSIDOU</strong> © 2026.</p>`
    },
    disclaimer: {
      title: 'Avertissement',
      body: `<p>Les réservations et paiements sont effectués exclusivement auprès des compagnies aériennes et partenaires agréés.</p>`
    },
    about: {
      title: 'À propos & Contact',
      body: `<p><strong>SkySnatch</strong> est une plateforme mondiale de recherche de vols pas chers.</p><p><strong>Développeur :</strong> SKYSIDOU — Algérie</p><p><strong>E-mail :</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    }
  },
  es: {
    privacy: {
      title: 'Política de privacidad',
      body: `<p><strong>Propietario:</strong> SKYSIDOU — Argelia</p><p>En <strong>SkySnatch</strong> respetamos tu privacidad y nunca recopilamos datos bancarios.</p><p>Contacto: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    },
    terms: {
      title: 'Términos de uso',
      body: `<p><strong>SkySnatch</strong> funciona como un metabuscador de vuelos reales a través de Travelpayouts y Duffel. Todos los derechos reservados a <strong>SKYSIDOU</strong> © 2026.</p>`
    },
    disclaimer: {
      title: 'Aviso legal',
      body: `<p>Las reservas y pagos se realizan exclusivamente a través de aerolíneas y proveedores autorizados.</p>`
    },
    about: {
      title: 'Nosotros y Contacto',
      body: `<p><strong>SkySnatch</strong> es una plataforma global para encontrar los vuelos más baratos.</p><p><strong>Desarrollador:</strong> SKYSIDOU — Argelia</p><p><strong>Correo:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    }
  },
  de: {
    privacy: {
      title: 'Datenschutzrichtlinie',
      body: `<p><strong>Inhaber:</strong> SKYSIDOU — Algerien</p><p>Bei <strong>SkySnatch</strong> respektieren wir Ihre Privatsphäre und erheben keine Bankdaten.</p><p>Kontakt: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    },
    terms: {
      title: 'Nutzungsbedingungen',
      body: `<p><strong>SkySnatch</strong> ist eine Flugsuchmaschine für echte Preise über Travelpayouts und Duffel. Alle Rechte vorbehalten © 2026 <strong>SKYSIDOU</strong>.</p>`
    },
    disclaimer: {
      title: 'Haftungsausschluss',
      body: `<p>Buchungen und Zahlungen erfolgen ausschließlich über Fluggesellschaften und autorisierte Reiseanbieter.</p>`
    },
    about: {
      title: 'Über uns & Kontakt',
      body: `<p><strong>SkySnatch</strong> ist eine globale Plattform für die günstigsten Flüge.</p><p><strong>Entwickler:</strong> SKYSIDOU — Algerien</p><p><strong>E-Mail:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
    }
  }
};

window.openLegalModal = function(type) {
  const langDocs = legalContent[currentLang] || legalContent.ar;
  const doc = langDocs[type];
  if (!doc) return;
  document.getElementById('modalBody').innerHTML = `<h3 style="color:var(--accent-sky);margin-bottom:1rem;">${doc.title}</h3><div style="display:grid;gap:0.75rem;line-height:1.7;">${doc.body}</div>`;
  document.getElementById('flightModal').classList.add('open');
};

document.getElementById('closeModal')?.addEventListener('click', () => {
  document.getElementById('flightModal').classList.remove('open');
});

// ==========================================
// Language Switcher (AR / EN / FR)
// ==========================================
const i18n = {
  ar: {
    dir: 'rtl',
    navHome: 'الرئيسية', navSearch: 'البحث عن رحلات', navDeals: 'أرخص العروض', navCountries: 'دول العالم',
    welcomePill: 'مرحباً بك في SkySnatch — بوابتك الذكية للسفر بأقل تكلفة',
    welcomeCta: 'ابدأ البحث عن رحلتك', welcomeRadar: 'شاهد أخطاء التسعير',
    heroBadge: 'مقارنة فورية لأكثر من 720 شركة طيران عالمية',
    tabRound: 'ذهاب وعودة', tabOne: 'ذهاب فقط', tabAny: 'أرخص وجهة في العالم',
    fromLabel: 'من (دولة المغادرة)', toLabel: 'إلى (دولة الوجهة)',
    departLabel: 'تاريخ المغادرة', returnLabel: 'تاريخ العودة',
    passengersLabel: 'المسافرون والفئة',
    searchBtn: 'ابحث عن أرخص سعر',
    resultsTitle: 'نتائج البحث المباشرة',
    sortCheapest: 'الأرخص', sortFastest: 'الأسرع', sortDirect: 'رحلات مباشرة'
  },
  en: {
    dir: 'ltr',
    navHome: 'Home', navSearch: 'Search Flights', navDeals: 'Best Deals', navCountries: 'Countries',
    welcomePill: 'Welcome to SkySnatch — Your smart gateway to cheap flights',
    welcomeCta: 'Start Searching Flights', welcomeRadar: 'View Error Fares',
    heroBadge: 'Instant comparison of 720+ global airlines',
    tabRound: 'Round Trip', tabOne: 'One Way', tabAny: 'Cheapest Anywhere',
    fromLabel: 'From (Departure Country)', toLabel: 'To (Destination Country)',
    departLabel: 'Departure Date', returnLabel: 'Return Date',
    passengersLabel: 'Passengers & Cabin',
    searchBtn: 'Find Cheapest Price',
    resultsTitle: 'Live Flight Results',
    sortCheapest: 'Cheapest', sortFastest: 'Fastest', sortDirect: 'Direct Flights'
  },
  fr: {
    dir: 'ltr',
    navHome: 'Accueil', navSearch: 'Rechercher', navDeals: 'Meilleures Offres', navCountries: 'Pays',
    welcomePill: 'Bienvenue sur SkySnatch — Votre portail de vols pas chers',
    welcomeCta: 'Rechercher un vol', welcomeRadar: 'Voir les erreurs de prix',
    heroBadge: 'Comparaison instantanée de +720 compagnies aériennes',
    tabRound: 'Aller-retour', tabOne: 'Aller simple', tabAny: 'Moins cher partout',
    fromLabel: 'De (Pays de départ)', toLabel: 'À (Pays de destination)',
    departLabel: 'Date de départ', returnLabel: 'Date de retour',
    passengersLabel: 'Passagers et classe',
    searchBtn: 'Trouver le meilleur prix',
    resultsTitle: 'Résultats en direct',
    sortCheapest: 'Moins cher', sortFastest: 'Plus rapide', sortDirect: 'Vols directs'
  },
  es: {
    dir: 'ltr',
    navHome: 'Inicio', navSearch: 'Buscar vuelos', navDeals: 'Mejores ofertas', navCountries: 'Países',
    welcomePill: 'Bienvenido a SkySnatch — Tu buscador inteligente de vuelos baratos',
    welcomeCta: 'Buscar tu vuelo', welcomeRadar: 'Ver tarifas de error',
    heroBadge: 'Comparación instantánea de +720 aerolíneas globales',
    tabRound: 'Ida y vuelta', tabOne: 'Solo ida', tabAny: 'Más barato en el mundo',
    fromLabel: 'Desde (País de salida)', toLabel: 'Hacia (País de destino)',
    departLabel: 'Fecha de salida', returnLabel: 'Fecha de regreso',
    passengersLabel: 'Pasajeros y clase',
    searchBtn: 'Buscar precio más barato',
    resultsTitle: 'Resultados en vivo',
    sortCheapest: 'Más barato', sortFastest: 'Más rápido', sortDirect: 'Vuelos directos'
  },
  de: {
    dir: 'ltr',
    navHome: 'Startseite', navSearch: 'Flüge suchen', navDeals: 'Beste Angebote', navCountries: 'Länder',
    welcomePill: 'Willkommen bei SkySnatch — Dein Portal für günstige Flüge',
    welcomeCta: 'Flugsuche starten', welcomeRadar: 'Error Fares ansehen',
    heroBadge: 'Sofortvergleich von 720+ weltweiten Fluggesellschaften',
    tabRound: 'Hin- und Rückflug', tabOne: 'Nur Hinflug', tabAny: 'Günstigstes Ziel weltweit',
    fromLabel: 'Von (Abflugland)', toLabel: 'Nach (Zielland)',
    departLabel: 'Abflugdatum', returnLabel: 'Rückflugdatum',
    passengersLabel: 'Passagiere & Klasse',
    searchBtn: 'Günstigsten Preis finden',
    resultsTitle: 'Live-Flugergebnisse',
    sortCheapest: 'Günstigster', sortFastest: 'Schnellster', sortDirect: 'Direktflüge'
  }
};

function applyLanguage(lang) {
  currentLang = lang;
  const t = i18n[lang] || i18n.ar;
  document.documentElement.lang = lang;
  document.documentElement.dir = t.dir;
  localStorage.setItem('skysnatch_lang', lang);

  const setText = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
  const setHTML = (sel, val) => { const el = document.querySelector(sel); if (el) el.innerHTML = val; };

  const navLinks = document.querySelectorAll('.nav-links .nav-link span');
  if (navLinks[0]) navLinks[0].textContent = t.navHome;
  if (navLinks[1]) navLinks[1].textContent = t.navSearch;
  if (navLinks[2]) navLinks[2].textContent = t.navDeals;
  if (navLinks[3]) navLinks[3].textContent = t.navCountries;

  setText('.welcome-pill span', t.welcomePill);
  setText('.welcome-cta span', t.welcomeCta);
  setText('.btn-secondary-glass span', t.welcomeRadar);
  setText('.hero-badge span', t.heroBadge);

  const extra = {
    ar: {
      welcomeTitle: 'سافر حول العالم <span class="highlight-text">بأرخص مما تتخيل</span>',
      welcomeDesc: '<strong>SkySnatch</strong> هو محرك بحث عالمي يراقب أكثر من 720 شركة طيران لحظة بلحظة لاقتناص أرخص التذاكر وأفضل الصفقات.',
      heroTitle: 'اكتشف أرخص تذاكر الطيران <span class="highlight-text">في كل أنحاء العالم</span>',
      heroSub: 'نراقب الأسعار لحظة بلحظة عبر جميع القارات لنمنحك أرخص رحلة ممكنة.',
      stats: ['دولة متصلة', 'متوسط التوفير', 'رسوم خفية'],
      cabins: ['اقتصادي', 'اقتصادي ممتاز', 'رجال الأعمال', 'الدرجة الأولى'],
      dealsTitle: 'أرخص العروض العالمية اليوم',
      dealsSub: 'تذاكر مخفضة تم رصدها عبر محركنا الذكي من أشهر المطارات',
      radarTitle: 'رادار أخطاء التسعير (Error Fares)',
      radarSub: 'تذاكر بأسعار منخفضة جداً بسبب أخطاء مؤقتة في أنظمة شركات الطيران!',
      legal: ['سياسة الخصوصية', 'شروط الاستخدام', 'إخلاء المسؤولية', 'من نحن واتصل بنا'],
      summaryDefault: 'عرض أرخص الرحلات المتاحة الآن'
    },
    en: {
      welcomeTitle: 'Travel the world <span class="highlight-text">for less than you think</span>',
      welcomeDesc: '<strong>SkySnatch</strong> is a global flight engine monitoring 720+ airlines to catch the cheapest tickets and best deals.',
      heroTitle: 'Discover the cheapest flights <span class="highlight-text">around the world</span>',
      heroSub: 'We track prices in real time across every continent to find your lowest fare.',
      stats: ['Connected Countries', 'Average Savings', 'Hidden Fees'],
      cabins: ['Economy', 'Premium Economy', 'Business', 'First Class'],
      dealsTitle: 'Cheapest Global Deals Today',
      dealsSub: 'Discounted tickets spotted by our smart engine from top airports',
      radarTitle: 'Error Fares Radar',
      radarSub: 'Ultra-cheap tickets caused by temporary airline pricing glitches!',
      legal: ['Privacy Policy', 'Terms of Service', 'Disclaimer', 'About & Contact'],
      summaryDefault: 'Showing the cheapest available flights now'
    },
    fr: {
      welcomeTitle: 'Voyagez dans le monde <span class="highlight-text">à prix mini</span>',
      welcomeDesc: '<strong>SkySnatch</strong> surveille +720 compagnies aériennes pour dénicher les billets les moins chers.',
      heroTitle: 'Découvrez les vols les moins chers <span class="highlight-text">dans le monde entier</span>',
      heroSub: 'Nous suivons les prix en temps réel sur tous les continents.',
      stats: ['Pays connectés', 'Économie moyenne', 'Frais cachés'],
      cabins: ['Économique', 'Éco Premium', 'Affaires', 'Première'],
      dealsTitle: 'Meilleures offres mondiales du jour',
      dealsSub: 'Billets à prix réduit détectés depuis les principaux aéroports',
      radarTitle: 'Radar des erreurs de prix',
      radarSub: 'Billets ultra-bas dus à des erreurs temporaires des compagnies !',
      legal: ['Confidentialité', 'Conditions', 'Avertissement', 'À propos & Contact'],
      summaryDefault: 'Affichage des vols les moins chers disponibles'
    },
    es: {
      welcomeTitle: 'Viaja por el mundo <span class="highlight-text">por menos de lo que imaginas</span>',
      welcomeDesc: '<strong>SkySnatch</strong> monitorea +720 aerolíneas para encontrar los vuelos más baratos.',
      heroTitle: 'Descubre los vuelos más baratos <span class="highlight-text">en todo el mundo</span>',
      heroSub: 'Rastreamos precios en tiempo real en todos los continentes.',
      stats: ['Países conectados', 'Ahorro promedio', 'Cargos ocultos'],
      cabins: ['Económica', 'Económica Premium', 'Ejecutiva', 'Primera Clase'],
      dealsTitle: 'Ofertas globales más baratas hoy',
      dealsSub: 'Billetes con descuento detectados desde los principales aeropuertos',
      radarTitle: 'Radar de tarifas de error',
      radarSub: '¡Vuelos súper baratos por errores temporales de aerolíneas!',
      legal: ['Privacidad', 'Términos', 'Aviso legal', 'Nosotros y Contacto'],
      summaryDefault: 'Mostrando los vuelos más baratos disponibles'
    },
    de: {
      welcomeTitle: 'Reise um die Welt <span class="highlight-text">günstiger als gedacht</span>',
      welcomeDesc: '<strong>SkySnatch</strong> überwacht über 720 Airlines für die günstigsten Flugtickets.',
      heroTitle: 'Entdecke die günstigsten Flüge <span class="highlight-text">weltweit</span>',
      heroSub: 'Wir verfolgen Preise in Echtzeit auf allen Kontinenten.',
      stats: ['Verbundene Länder', 'Ø Ersparnis', 'Versteckte Gebühren'],
      cabins: ['Economy', 'Premium Economy', 'Business', 'First Class'],
      dealsTitle: 'Günstigste Welt-Deals heute',
      dealsSub: 'Reduzierte Tickets von den wichtigsten Flughäfen',
      radarTitle: 'Error-Fares-Radar',
      radarSub: 'Extrem günstige Tickets durch vorübergehende Preisfehler!',
      legal: ['Datenschutz', 'AGB', 'Haftungsausschluss', 'Über uns & Kontakt'],
      summaryDefault: 'Die günstigsten verfügbaren Flüge werden angezeigt'
    }
  }[lang] || {};

  if (extra.welcomeTitle) {
    const rest = {
      ar: {
        docTitle: 'SkySnatch — أرخص تذاكر الطيران في العالم',
        globeLabel: 'مسارات جوية نشطة الآن',
        routeLabel: 'الجزائر ✈ دبي — $245',
        radarBadge: 'بث مباشر لأخطاء التسعير',
        originPh: 'اختر دولة المغادرة...',
        destPh: 'اختر دولة الوجهة...',
        toast: 'تم تفعيل تنبيه الأسعار بنجاح!',
        footer: 'تطوير وإدارة: <strong>SKYSIDOU</strong> (<a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky); text-decoration: none;">sidoumellouk8@gmail.com</a>) — جميع الحقوق محفوظة © 2026'
      },
      en: {
        docTitle: 'SkySnatch — Cheapest Flights Worldwide',
        globeLabel: 'Active flight routes now',
        routeLabel: 'Algiers ✈ Dubai — $245',
        radarBadge: 'Live Error Fares Feed',
        originPh: 'Select departure country...',
        destPh: 'Select destination country...',
        toast: 'Price alert enabled successfully!',
        footer: 'Developed by <strong>SKYSIDOU</strong> (<a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky); text-decoration: none;">sidoumellouk8@gmail.com</a>) — All Rights Reserved © 2026'
      },
      fr: {
        docTitle: 'SkySnatch — Vols les moins chers du monde',
        globeLabel: 'Itinéraires aériens actifs',
        routeLabel: 'Alger ✈ Dubaï — 245 $',
        radarBadge: 'Flux en direct des erreurs de prix',
        originPh: 'Choisir le pays de départ...',
        destPh: 'Choisir le pays de destination...',
        toast: 'Alerte de prix activée avec succès !',
        footer: 'Développé par <strong>SKYSIDOU</strong> (<a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky); text-decoration: none;">sidoumellouk8@gmail.com</a>) — Tous droits réservés © 2026'
      },
      es: {
        docTitle: 'SkySnatch — Vuelos más baratos del mundo',
        globeLabel: 'Rutas aéreas activas ahora',
        routeLabel: 'Argel ✈ Dubái — $245',
        radarBadge: 'Alertas en vivo de tarifas de error',
        originPh: 'Selecciona país de salida...',
        destPh: 'Selecciona país de destino...',
        toast: '¡Alerta de precios activada!',
        footer: 'Desarrollado por <strong>SKYSIDOU</strong> (<a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky); text-decoration: none;">sidoumellouk8@gmail.com</a>) — Todos los derechos reservados © 2026'
      },
      de: {
        docTitle: 'SkySnatch — Günstigste Flüge weltweit',
        globeLabel: 'Aktive Flugrouten jetzt',
        routeLabel: 'Algier ✈ Dubai — 245 $',
        radarBadge: 'Live-Feed für Error Fares',
        originPh: 'Abflugland wählen...',
        destPh: 'Zielland wählen...',
        toast: 'Preisalarm erfolgreich aktiviert!',
        footer: 'Entwickelt von <strong>SKYSIDOU</strong> (<a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky); text-decoration: none;">sidoumellouk8@gmail.com</a>) — Alle Rechte vorbehalten © 2026'
      }
    }[lang] || {};

    if (rest.docTitle) document.title = rest.docTitle;
    setHTML('.welcome-title', extra.welcomeTitle);
    setHTML('.welcome-desc', extra.welcomeDesc);
    setHTML('.hero-title', extra.heroTitle);
    setText('.hero-subtitle', extra.heroSub);
    document.querySelectorAll('.stat-label').forEach((el, i) => { if (extra.stats[i]) el.textContent = extra.stats[i]; });
    document.querySelectorAll('#cabinClass option').forEach((el, i) => { if (extra.cabins[i]) el.textContent = extra.cabins[i]; });
    setText('.globe-overlay-card span', rest.globeLabel);
    setText('#activeRouteLabel', rest.routeLabel);
    setHTML('.radar-badge', `<i data-lucide="radio"></i> ${rest.radarBadge}`);
    setText('#deals-section .section-title', extra.dealsTitle);
    setText('#deals-section .section-subtitle', extra.dealsSub);
    setText('#radar-section .section-title', extra.radarTitle);
    setText('#radar-section .section-subtitle', extra.radarSub);
    document.querySelectorAll('.legal-link-btn').forEach((el, i) => { if (extra.legal[i]) el.textContent = extra.legal[i]; });
    setHTML('.footer p', rest.footer);
    setText('#toastMessage', rest.toast);
    const oEl = document.getElementById('originInput');
    const dEl = document.getElementById('destInput');
    if (oEl && rest.originPh) oEl.placeholder = rest.originPh;
    if (dEl && rest.destPh) dEl.placeholder = rest.destPh;
    if (!lastFetchedFlights.length) setText('#resultsSummary', extra.summaryDefault);
  }

  setText('.trip-tab[data-type="roundtrip"] span', t.tabRound);
  setText('.trip-tab[data-type="oneway"] span', t.tabOne);
  setText('.trip-tab[data-type="anywhere"] span', t.tabAny);

  setHTML('label[for="originInput"]', `<i data-lucide="plane-takeoff"></i> ${t.fromLabel}`);
  setHTML('label[for="destInput"]', `<i data-lucide="plane-landing"></i> ${t.toLabel}`);
  setHTML('label[for="departDate"]', `<i data-lucide="calendar"></i> ${t.departLabel}`);
  setHTML('label[for="returnDate"]', `<i data-lucide="calendar-check"></i> ${t.returnLabel}`);
  setHTML('label[for="passengerCount"]', `<i data-lucide="users"></i> ${t.passengersLabel}`);
  setText('.search-form-grid .search-submit-btn span', t.searchBtn);
  setText('#resultsSection .section-title', t.resultsTitle);

  const sortBtns = document.querySelectorAll('.sort-btn');
  if (sortBtns[0]) sortBtns[0].innerHTML = `<i data-lucide="badge-dollar-sign"></i> ${t.sortCheapest}`;
  if (sortBtns[1]) sortBtns[1].innerHTML = `<i data-lucide="zap"></i> ${t.sortFastest}`;
  if (sortBtns[2]) sortBtns[2].innerHTML = `<i data-lucide="git-commit-horizontal"></i> ${t.sortDirect}`;
  syncLocalizedInputs(lang);
  renderFlights(lastFetchedFlights);
  lucide.createIcons();
}

const langSelectEl = document.getElementById('langSelect');
const savedLang = localStorage.getItem('skysnatch_lang') || 'ar';
if (langSelectEl) {
  langSelectEl.value = savedLang;
  langSelectEl.addEventListener('change', (e) => applyLanguage(e.target.value));
}
// ==========================================
// Country -> International Airports Sub-Select
// ==========================================
const uniqueCountries = [...new Map(worldAirports.map(a => [a.country, { country: a.country, flag: a.flag }])).values()];

function populateAirportsForCountry(countryName, selectId, preserveCode = '') {
  const select = document.getElementById(selectId);
  if (!select) return;
  const canonical = findCountryKey(countryName);
  const airports = worldAirports.filter(a => a.country === canonical);
  if (!airports.length) {
    select.innerHTML = `<option value="ALG">${getDyn().selectAirport}</option>`;
    return;
  }
  select.innerHTML = airports
    .map(a => `<option value="${a.code}">${getAirportNameLabel(a, currentLang)} (${a.code})</option>`)
    .join('');
  if (preserveCode && airports.some(a => a.code === preserveCode)) {
    select.value = preserveCode;
  }
}

function syncLocalizedInputs(lang) {
  const oEl = document.getElementById('originInput');
  const dEl = document.getElementById('destInput');
  const oSel = document.getElementById('originAirportSelect');
  const dSel = document.getElementById('destAirportSelect');

  if (oEl) {
    const oKey = oEl.dataset.countryKey || findCountryKey(oEl.value) || 'الجزائر';
    oEl.dataset.countryKey = oKey;
    oEl.value = getCountryLabel(oKey, lang);
    populateAirportsForCountry(oKey, 'originAirportSelect', oSel?.value || '');
  }
  if (dEl) {
    if (currentTripType === 'anywhere') {
      dEl.value = getDyn().anywhereLabel;
    } else {
      const dKey = dEl.dataset.countryKey || findCountryKey(dEl.value) || 'فرنسا';
      dEl.dataset.countryKey = dKey;
      dEl.value = getCountryLabel(dKey, lang);
      populateAirportsForCountry(dKey, 'destAirportSelect', dSel?.value || '');
    }
  }
}

function setupCountryOnlyDropdown(inputId, arrowId, menuId, airportSelectId) {
  const input = document.getElementById(inputId);
  const arrow = document.getElementById(arrowId);
  const menu = document.getElementById(menuId);
  if (!input || !arrow || !menu) return;

  function renderCountriesMenu(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const list = q
      ? uniqueCountries.filter(c => {
          const ar = c.country.toLowerCase();
          const loc = getCountryLabel(c.country, currentLang).toLowerCase();
          const en = getCountryLabel(c.country, 'en').toLowerCase();
          return ar.includes(q) || loc.includes(q) || en.includes(q);
        })
      : uniqueCountries;

    if (!list.length) {
      menu.innerHTML = `<div class="dropdown-item" style="color:var(--text-secondary);">${getDyn().noCountry}</div>`;
      return;
    }

    menu.innerHTML = list.map(c => `
      <div class="dropdown-item" data-country="${c.country}">
        <span>${c.flag} ${getCountryLabel(c.country, currentLang)}</span>
        <span class="dropdown-item-sub">${getDyn().intlAirports}</span>
      </div>
    `).join('');
  }

  function selectCountryItem(e) {
    const item = e.target.closest('.dropdown-item[data-country]');
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    const chosenKey = item.dataset.country;
    input.dataset.countryKey = chosenKey;
    input.value = getCountryLabel(chosenKey, currentLang);
    populateAirportsForCountry(chosenKey, airportSelectId);
    menu.classList.remove('open');
    arrow.classList.remove('open');
    input.blur();
  }

  let touchStartX = 0;
  let touchStartY = 0;
  menu.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (t) {
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    }
  }, { passive: true });

  menu.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = Math.abs(t.clientX - touchStartX);
    const dy = Math.abs(t.clientY - touchStartY);
    if (dx < 10 && dy < 10) {
      selectCountryItem(e);
    }
  });

  menu.addEventListener('click', selectCountryItem);

  arrow.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('open');
    document.querySelectorAll('.country-dropdown-menu').forEach(m => m.classList.remove('open'));
    document.querySelectorAll('.dropdown-arrow-btn').forEach(a => a.classList.remove('open'));
    if (!isOpen) {
      renderCountriesMenu('');
      menu.classList.add('open');
      arrow.classList.add('open');
    }
  });

  input.addEventListener('focus', () => {
    renderCountriesMenu('');
    menu.classList.add('open');
    arrow.classList.add('open');
  });

  input.addEventListener('input', () => {
    renderCountriesMenu(input.value);
    menu.classList.add('open');
    arrow.classList.add('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest(`#${menuId}`) && e.target !== input && !e.target.closest(`#${arrowId}`)) {
      menu.classList.remove('open');
      arrow.classList.remove('open');
    }
  });
}

setupCountryOnlyDropdown('originInput', 'originArrow', 'originDropdown', 'originAirportSelect');
setupCountryOnlyDropdown('destInput', 'destArrow', 'destDropdown', 'destAirportSelect');

// Initialize default airports for Algeria and France
const initOriginEl = document.getElementById('originInput');
const initDestEl = document.getElementById('destInput');
if (initOriginEl) initOriginEl.dataset.countryKey = 'الجزائر';
if (initDestEl) initDestEl.dataset.countryKey = 'فرنسا';
populateAirportsForCountry('الجزائر', 'originAirportSelect');
populateAirportsForCountry('فرنسا', 'destAirportSelect');

// Apply saved language AFTER dropdowns and inputs are initialized
applyLanguage(savedLang);

// ==========================================
// Trip Type Tabs (Roundtrip / One-way / Anywhere)
// ==========================================
const returnDateGroup = document.getElementById('returnDateGroup');
const returnDateInput = document.getElementById('returnDate');
const destInputEl = document.getElementById('destInput');
const destWrapEl = destInputEl?.closest('.custom-select-wrap');
let savedDestCountryKey = 'فرنسا';

document.querySelectorAll('.trip-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.trip-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTripType = tab.dataset.type || 'roundtrip';

    if (currentTripType === 'oneway') {
      if (returnDateGroup) returnDateGroup.style.display = 'none';
      if (returnDateInput) returnDateInput.required = false;
      if (destWrapEl) destWrapEl.style.display = '';
      if (destInputEl) {
        destInputEl.required = true;
        destInputEl.dataset.countryKey = savedDestCountryKey;
        destInputEl.value = getCountryLabel(savedDestCountryKey, currentLang);
      }
    } else if (currentTripType === 'anywhere') {
      if (returnDateGroup) returnDateGroup.style.display = 'none';
      if (returnDateInput) returnDateInput.required = false;
      if (destInputEl && destInputEl.dataset.countryKey) {
        savedDestCountryKey = destInputEl.dataset.countryKey;
      }
      if (destInputEl) {
        destInputEl.value = getDyn().anywhereLabel;
        destInputEl.required = false;
      }
      if (destWrapEl) destWrapEl.style.display = 'none';
    } else {
      if (returnDateGroup) returnDateGroup.style.display = '';
      if (destWrapEl) destWrapEl.style.display = '';
      if (destInputEl) {
        destInputEl.required = true;
        destInputEl.dataset.countryKey = savedDestCountryKey;
        destInputEl.value = getCountryLabel(savedDestCountryKey, currentLang);
      }
    }
  });
});

// Override search submit to use the selected international airport codes
document.getElementById('flightSearchForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const originCode = document.getElementById('originAirportSelect')?.value || 'ALG';
  const destCode = currentTripType === 'anywhere'
    ? ''
    : (document.getElementById('destAirportSelect')?.value || 'CDG');
  const departDate = document.getElementById('departDate')?.value || '2027-01-10';
  const d = getDyn();

  const summary = document.getElementById('resultsSummary');
  if (summary) {
    summary.textContent = currentTripType === 'anywhere'
      ? d.searchingAnywhere(originCode)
      : d.searchingRoute(originCode, destCode);
  }

  const [tpResults, dfResults] = currentTripType === 'anywhere'
    ? [await fetchTravelpayouts(originCode, '', departDate.slice(0, 7)), []]
    : await Promise.all([
        fetchTravelpayouts(originCode, destCode, departDate.slice(0, 7)),
        fetchDuffel(originCode, destCode, departDate)
      ]);

  lastFetchedFlights = [...tpResults, ...dfResults];
  lastFetchedFlights._searched = true;
  if (summary) {
    summary.textContent = lastFetchedFlights.length
      ? (currentTripType === 'anywhere'
          ? d.foundAnywhere(lastFetchedFlights.length, originCode)
          : d.foundRoute(lastFetchedFlights.length, originCode, destCode))
      : d.readyRoute(originCode, destCode);
  }
  renderFlights(lastFetchedFlights, originCode, destCode);
  document.getElementById('resultsSection')?.scrollIntoView({ behavior: 'smooth' });
});
