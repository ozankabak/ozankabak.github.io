// Every input of the model, with its default, the class it belongs to and where it comes from.
//
// Classes, as the post's control panel explains them:
//   1  choices: no source can set them; the institution decides
//   2  estimates: no good measurement exists, so the value is a judgment with a wide range
//   3  well known: measured or published values; editable, but solid
//
// `fn` names the post's footnote that gives the source. `range` (class 2) is the plausible
// span the text and the sensitivity table use. Money is in US dollars, power in kW.

const USD_TRY = 51.02; // 7 Dec 2026 (Diken); used to convert every Turkish price
const EUR_TRY = 55.27; // the same day; for prices quoted in euros

export const INPUTS = [
  // ---- 1. Choices ----------------------------------------------------------------------
  { id: "usage", cls: 1, value: 1, min: 0, max: 1, step: 0.05, unit: "share",
    label: { en: "Usage, from typical (0) to heavy (1)", tr: "Kullanım, tipikten (0) yoğuna (1)" },
    note: { en: "Interpolates between the GitHub Copilot median and P90 users.", tr: "GitHub Copilot'un medyan ve P90 kullanıcıları arasında doğrusal olarak değişiyor." },
    fn: "copilot" },
  { id: "blend", cls: 1, value: 0.2, min: 0, max: 1, step: 0.05, unit: "share",
    label: { en: "Share of work on the top model (blend)", tr: "Üst modele giden iş payı (karışım)" } },
  { id: "qwen", cls: 1, value: false, unit: "bool",
    label: { en: "Mid-size model: Qwen4 instead of DeepSeek V4.1 Flash", tr: "Orta boy model: DeepSeek V4.1 Flash yerine Qwen4" },
    fn: "qwen4" },
  { id: "shift", cls: 1, value: 0.7, min: 0, max: 0.95, step: 0.05, unit: "share",
    label: { en: "Work moved out of busy hours (s)", tr: "Yoğun saatlerin dışına kaydırılan iş (s)" } },
  { id: "group_engineers", cls: 1, value: 28000, min: 1000, max: 200000, step: 1000, unit: "int",
    label: { en: "Engineers in the group of institutions", tr: "Kurumlar grubundaki mühendisler" },
    note: { en: "Default: two thirds of the 42,000 staff of the foundation companies, which the seven in the text lead.", tr: "Varsayılan: başını metindeki yedi şirketin çektiği vakıf şirketlerinin 42.000 çalışanının üçte ikisi." },
    fn: "ssb" },
  { id: "speed", cls: 1, value: 30, options: [30, 50], unit: "tok/s",
    label: { en: "Output speed per user", tr: "Kullanıcı başına çıktı hızı" },
    note: { en: "The two speeds with measurements behind them.", tr: "Ölçümü olan iki hız." } },
  { id: "min_servers", cls: 1, value: 2, min: 1, max: 4, step: 1, unit: "int",
    label: { en: "Smallest deployment", tr: "En küçük kurulum" },
    note: { en: "Two lets one server fail without stopping the service.", tr: "İki sunucu, biri arızalandığında hizmetin sürmesini sağlar." } },
  { id: "ops_staff", cls: 1, value: 4, min: 1, max: 10, step: 1, unit: "int",
    label: { en: "Operations engineers per deployment", tr: "Kurulum başına operasyon mühendisi" } },
  { id: "writeoff_years", cls: 1, value: 5, min: 3, max: 8, step: 1, unit: "years",
    label: { en: "Write-off period for hardware", tr: "Donanımın amortisman süresi" },
    note: { en: "Large cloud providers write servers off over five to six years.", tr: "Büyük bulut sağlayıcıları sunucuları beş ila altı yılda amorti ediyor." },
    fn: "writeoff" },
  { id: "interest", cls: 1, value: 0.06, min: 0, max: 0.15, step: 0.005, unit: "share",
    label: { en: "Interest rate on capital, in dollars", tr: "Sermayenin faizi, dolar cinsinden" },
    note: { en: "What the institution pays to borrow, or what its cash would earn elsewhere.", tr: "Kurumun borçlanma maliyeti ya da parasının başka yerde getireceği faiz." } },

  // ---- 2. Estimates ------------------------------------------------------------------------
  { id: "peak_factor", cls: 2, value: 2, range: [1.5, 3], min: 1.2, max: 4, step: 0.1, unit: "x",
    label: { en: "Busiest hour / working-hours average", tr: "En yoğun saat / çalışma saatleri ortalaması" },
    fn: "copilot" },
  { id: "kimi_factor", cls: 2, value: 1, range: [0.5, 1.5], min: 0.25, max: 2, step: 0.05, unit: "x",
    label: { en: "Kimi throughput on the B300, against the measurement", tr: "Kimi'nin B300'deki işlem hacmi, ölçüme göre" },
    fn: "agentx" },
  { id: "mid_factor", cls: 2, value: 1, range: [0.5, 1.4], min: 0.25, max: 2, step: 0.05, unit: "x",
    label: { en: "Mid-size model's throughput on the B300, against the figure I use", tr: "Orta boy modelin B300'deki işlem hacmi, kullandığım sayıya göre" },
    fn: "dsflash-b300" },
  { id: "mid_tokens", cls: 2, value: 1, range: [0.55, 1.05], min: 0.35, max: 1.4, step: 0.01, unit: "x",
    label: { en: "Tokens the mid-size model needs for Kimi's work, against Artificial Analysis's ratio", tr: "Orta boy modelin Kimi'nin işi için harcadığı token, Artificial Analysis'in oranına göre" },
    fn: "aa" },
  { id: "chat_prompts", cls: 2, value: 10, range: [2.3, 50], min: 1, max: 100, step: 1, unit: "prompts/day",
    label: { en: "Chat prompts per person per working day (other staff)", tr: "İş günü başına kişi başı sohbet istemi (diğer çalışanlar)" },
    fn: "redbox" },
  { id: "chat_tokens", cls: 2, value: 10000, range: [2000, 10000], min: 1000, max: 30000, step: 1000, unit: "int",
    label: { en: "Tokens per chat prompt (other staff)", tr: "Sohbet istemi başına token (diğer çalışanlar)" },
    fn: "redbox" },
  { id: "idle_share", cls: 2, value: 0.2, range: [0.1, 0.4], min: 0.05, max: 0.6, step: 0.05, unit: "share",
    label: { en: "Idle draw, as a share of full power", tr: "Boştaki çekiş, tam gücün payı olarak" },
    fn: "idle" },
  { id: "powerdown", cls: 2, value: true, unit: "bool",
    label: { en: "Switch off idle servers", tr: "Boştaki sunucuları kapatma" } },
  { id: "on_util", cls: 2, value: 0.8, range: [0.6, 0.9], min: 0.3, max: 1, step: 0.05, unit: "share",
    label: { en: "Load of the servers left on, with switching off (ρ)", tr: "Kapatma varken açık sunucuların yükü (ρ)" },
    note: { en: "My estimate: room for bursts above the hour's average.", tr: "Benim tahminim: saat ortalamasının üstündeki ani artışlar için pay." } },
  { id: "server_price", cls: 2, value: 550000, range: [500000, 650000], min: 300000, max: 800000, step: 2500, unit: "USD",
    label: { en: "Price of one 8-GPU B300 server", tr: "8 GPU'lu bir B300 sunucunun fiyatı" },
    fn: "b300" },
  { id: "residual", cls: 2, value: 0.3, range: [0, 0.5], min: 0, max: 0.8, step: 0.05, unit: "share",
    label: { en: "Value of a server at the end of its write-off, share of its price", tr: "Amortisman sonunda sunucunun değeri, fiyatının payı olarak" },
    fn: "residual" },
  { id: "power_trend", cls: 2, value: -0.017, range: [-0.03, 0.03], min: -0.1, max: 0.1, step: 0.001, unit: "share",
    label: { en: "Yearly change in the price of grid power, in dollars", tr: "Şebeke elektriği fiyatının dolar cinsinden yıllık değişimi" },
    fn: "power-trend" },
  { id: "integration", cls: 2, value: 75000, range: [50000, 100000], min: 0, max: 250000, step: 5000, unit: "USD",
    label: { en: "Racks, network and integration per server", tr: "Sunucu başına kabin, ağ ve entegrasyon" },
    note: { en: "My estimate: no source I found breaks these costs down. It also covers the plant's inverters and the switch that islands the site.",
      tr: "Tahminim: bu maliyetleri kalem kalem veren bir kaynak bulamadım. Santralin invertörlerini ve sahayı şebekeden ayıran şalteri de kapsıyor." } },
  { id: "support", cls: 2, value: 20000, range: [10000, 30000], min: 0, max: 60000, step: 1000, unit: "USD/year",
    label: { en: "Support and upkeep per server per year", tr: "Sunucu başına yıllık destek ve bakım" },
    note: { en: "My estimate: hardware support and spare parts; it also covers the container's cooling upkeep and insurance.",
      tr: "Tahminim: donanım desteği ve yedek parça. Konteynerin soğutma bakımını ve sigortayı da kapsıyor." }, fn: "support" },
  { id: "container_per_kw", cls: 2, value: 4400, range: [3300, 6500], min: 2000, max: 10000, step: 50, unit: "USD/kW",
    label: { en: "Container with cooling and power, per kW of IT", tr: "Soğutma ve güç donanımlı konteyner, BT yükünün kW'ı başına" },
    fn: "modular" },
  { id: "pv_capex", cls: 2, value: 650, range: [550, 750], min: 400, max: 1000, step: 10, unit: "USD/kWp",
    label: { en: "Solar, installed", tr: "Güneş paneli, kurulu" }, fn: "irena" },
  { id: "bat_capex", cls: 2, value: 500, range: [300, 650], min: 100, max: 800, step: 10, unit: "USD/kWh",
    label: { en: "Batteries, installed", tr: "Batarya, kurulu" }, fn: "maxxen" },
  { id: "gen_capex", cls: 2, value: 850, range: [650, 1035], min: 400, max: 1500, step: 5, unit: "USD/kW",
    label: { en: "Generator, installed", tr: "Jeneratör, kurulu" }, fn: "genset" },
  { id: "sell", cls: 2, value: 2.2537 / USD_TRY, range: [2.2537 / USD_TRY, 2.9097 / USD_TRY], min: 0, max: 0.1, step: "any", unit: "USD/kWh",
    label: { en: "Price of surplus solar sold to the grid", tr: "Şebekeye satılan fazla güneş elektriğinin fiyatı" },
    fn: "surplus-price" },

  // ---- 3. Well known ---------------------------------------------------------------------
  { id: "aselsan_engineers", cls: 3, value: 10000, min: 1000, max: 50000, step: 500, unit: "int",
    label: { en: "Aselsan's engineers", tr: "Aselsan'ın mühendisleri" }, fn: "akyol-aug" },
  { id: "other_ratio", cls: 3, value: 0.5, min: 0, max: 2, step: 0.05, unit: "x",
    label: { en: "Other staff per engineer", tr: "Mühendis başına diğer çalışan" }, fn: "akyol-aug" },
  { id: "median_prompt", cls: 3, value: 3.2e6, unit: "int",
    label: { en: "Prompt tokens per week, median user", tr: "Haftalık istem token'ı, medyan kullanıcı" }, fn: "copilot" },
  { id: "median_output", cls: 3, value: 33e3, unit: "int",
    label: { en: "Output tokens per week, median user", tr: "Haftalık çıktı token'ı, medyan kullanıcı" }, fn: "copilot" },
  { id: "p90_prompt", cls: 3, value: 38e6, unit: "int",
    label: { en: "Prompt tokens per week, P90 user", tr: "Haftalık istem token'ı, P90 kullanıcı" }, fn: "copilot" },
  { id: "p90_output", cls: 3, value: 282e3, unit: "int",
    label: { en: "Output tokens per week, P90 user", tr: "Haftalık çıktı token'ı, P90 kullanıcı" }, fn: "copilot" },
  { id: "uncached", cls: 3, value: 5 / 68, min: 0.01, max: 1, step: 0.005, unit: "share",
    label: { en: "Uncached share of prompt tokens", tr: "Önbellekte olmayan istem token'ı payı" }, fn: "copilot" },
  { id: "work_hours", cls: 3, value: 45, min: 30, max: 60, step: 1, unit: "hours/week",
    label: { en: "Working hours per week", tr: "Haftalık çalışma saati" }, fn: "labor" },
  { id: "server_kw", cls: 3, value: 15, min: 10, max: 20, step: 0.5, unit: "kW",
    label: { en: "Full draw of one B300 server", tr: "Bir B300 sunucunun tam çekişi" }, fn: "b300" },
  { id: "cooling", cls: 3, value: 1.15, min: 1.05, max: 1.6, step: 0.01, unit: "x",
    label: { en: "Cooling overhead (PUE) in a container", tr: "Konteynerde soğutma payı (PUE)" }, fn: "ashrae" },
  { id: "tariff", cls: 3, value: (3.98 + 4.81) / 2 / USD_TRY, min: 0.03, max: 0.2, step: 0.001, unit: "USD/kWh",
    label: { en: "Industrial grid tariff, before taxes", tr: "Sanayi elektrik tarifesi, vergiler hariç" }, fn: "tariff" },
  { id: "diesel", cls: 3, value: 87 / USD_TRY, min: 0.5, max: 3, step: 0.01, unit: "USD/L",
    label: { en: "Diesel", tr: "Motorin" }, fn: "diesel" },
  { id: "ops_cost", cls: 3, value: 85000, min: 30000, max: 200000, step: 1000, unit: "USD/year",
    label: { en: "Employer's cost of one operations engineer", tr: "Bir operasyon mühendisinin işverene maliyeti" }, fn: "salary" },
];

// Constants of the model that the panel doesn't offer, with their sources.
export const FIXED = {
  week_hours: 168,
  floor_on: 2,             // servers that always stay on
  gen_l_per_kwh: 0.26,     // diesel per kWh at full load (Powering Large Loads, ch. 4)
  gen_var_om: 0.016,       // $/kWh variable O&M of the generator (same)
  gen_fixed_om: 13,        // $/kW-year (same)
  pv_om: 16,               // $/kWp-year (NREL ATB 2024)
  rte: 0.85,               // battery round trip (NREL ATB 2025)
  pv_life: 30, bat_life: 15, gen_life: 20,
  land_ha_per_mwp: [1.15, 2.0],
  utc_offset: 3,           // Turkey
  workday_start: 8,        // weekday working hours, local
  workdays: 5,             // working days per week
  rd_spend: 1.36e9,        // Aselsan R&D, 2025
  api_price: { kimi: [2.0, 10.0], qwen: [0.06, 0.36], deepseek: [0.30, 1.20] }, // $ per million input, output tokens
  claude_code: [150, 250], // $ per developer per month (Anthropic)
  usd_per_eur: EUR_TRY / USD_TRY,
  maxxen_eur: [450, 500],  // € per kWh installed, Maxxen's band for 0.5-2 MWh
};

export function defaults() {
  const v = {};
  for (const d of INPUTS) v[d.id] = d.value;
  return v;
}
