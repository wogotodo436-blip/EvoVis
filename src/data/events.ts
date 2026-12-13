import { EvolutionEvent } from "@/types";

/**
 * Key events in the history of life, shown as markers on the timeline.
 */
export const evolutionEvents: EvolutionEvent[] = [
  {
    id: "origin-life",
    title: { en: "Origin of Life", ru: "Зарождение жизни" },
    timeMa: 4000,
    description: {
      en: "The last universal common ancestor (LUCA) lives near hydrothermal vents; metabolism based on RNA emerges.",
      ru: "Последний универсальный общий предок (ПУЖЖ) живёт у гидротермальных источников; возникает метаболизм на основе РНК.",
    },
    type: "innovation",
    color: "#ef4444",
  },
  {
    id: "goe",
    title: { en: "Great Oxidation Event", ru: "Великая кислородная катастрофа" },
    timeMa: 2400,
    description: {
      en: "Cyanobacterial photosynthesis floods the atmosphere with oxygen, rusting the oceans and reshaping life.",
      ru: "Фотосинтез цианобактерий насыщает атмосферу кислородом, «ржавеют» океаны, жизнь перестраивается.",
    },
    type: "climate",
    color: "#f59e0b",
  },
  {
    id: "first-eukaryotes",
    title: { en: "First Eukaryotes", ru: "Первые эукариоты" },
    timeMa: 2100,
    description: {
      en: "Endosymbiosis fuses bacteria with a host cell, giving rise to cells with nuclei and mitochondria.",
      ru: "Эндосимбиоз объединяет бактерии с клеткой-хозяином, давая начало клеткам с ядром и митохондриями.",
    },
    type: "innovation",
    color: "#a855f7",
  },
  {
    id: "snowball-earth",
    title: { en: "Snowball Earth", ru: "Земля-снежок" },
    timeMa: 650,
    description: {
      en: "Earth may have been nearly fully covered in ice; the glaciations end just before animal life diversifies.",
      ru: "Земля, возможно, почти полностью покрывалась льдом; оледенения заканчиваются перед расцветом животной жизни.",
    },
    type: "climate",
    color: "#38bdf8",
  },
  {
    id: "avalon-explosion",
    title: { en: "Avalon Explosion", ru: "Авалонский взрыв" },
    timeMa: 575,
    description: {
      en: "Ediacaran biota — the first complex, soft-bodied multicellular organisms — appear in the oceans.",
      ru: "Эдиакарская биота — первые сложные мягкотелые многоклеточные организмы — появляется в океанах.",
    },
    type: "radiation",
    color: "#84cc16",
  },
  {
    id: "cambrian-explosion",
    title: { en: "Cambrian Explosion", ru: "Кембрийский взрыв" },
    timeMa: 541,
    description: {
      en: "Most major animal phyla appear in the fossil record within ~20 million years, including the first predators.",
      ru: "Большинство основных типов животных появляется в летописи в течение ~20 миллионов лет, включая первых хищников.",
    },
    type: "radiation",
    color: "#eab308",
  },
  {
    id: "land-plants",
    title: { en: "Plants Colonize Land", ru: "Растения осваивают сушу" },
    timeMa: 470,
    description: {
      en: "Cooksonia and other early vascular plants transform barren landscapes into green ecosystems.",
      ru: "Куксония и другие ранние сосудистые растения превращают безжизненные ландшафты в зелёные экосистемы.",
    },
    type: "innovation",
    color: "#4ade80",
  },
  {
    id: "ordovician-extinction",
    title: { en: "Ordovician–Silurian Extinction", ru: "Ордовикско-силурийское вымирание" },
    timeMa: 443,
    description: {
      en: "Two pulses of extinction, linked to glaciation, eliminate ~85% of marine species.",
      ru: "Две волны вымирания, связанные с оледенением, уничтожают ~85% морских видов.",
    },
    type: "extinction",
    color: "#94a3b8",
  },
  {
    id: "devonian-extinction",
    title: { en: "Late Devonian Extinction", ru: "Позднедевонское вымирание" },
    timeMa: 372,
    description: {
      en: "Prolonged extinction event hits marine life, especially reef-builders, while tetrapods reach land.",
      ru: "Затяжное вымирание наносит удар по морской жизни, особенно рифостроителям, пока четвероногие выходят на сушу.",
    },
    type: "extinction",
    color: "#94a3b8",
  },
  {
    id: "great-dying",
    title: { en: "Permian–Triassic Extinction (Great Dying)", ru: "Пермско-триасовое вымирание (великое)" },
    timeMa: 252,
    description: {
      en: "The most severe extinction in Earth's history: volcanic eruptions and anoxia wipe out ~90% of species.",
      ru: "Сильнейшее вымирание в истории Земли: вулканические извержения и бескислородие уничтожают ~90% видов.",
    },
    type: "extinction",
    color: "#dc2626",
  },
  {
    id: "first-birds",
    title: { en: "First Birds", ru: "Первые птицы" },
    timeMa: 150,
    description: {
      en: "Archaeopteryx and other feathered dinosaurs show the dinosaurian origin of birds.",
      ru: "Археоптерикс и другие оперённые динозавры показывают происхождение птиц от динозавров.",
    },
    type: "innovation",
    color: "#f97316",
  },
  {
    id: "kpg",
    title: { en: "Cretaceous–Paleogene Extinction", ru: "Мелово-палеогеновое вымирание" },
    timeMa: 66,
    description: {
      en: "An asteroid impact ends the reign of non-avian dinosaurs; mammals and birds survive and radiate.",
      ru: "Падение астероида кладёт конец эпохе не-птичьих динозавров; млекопитающие и птицы выживают и расцветают.",
    },
    type: "extinction",
    color: "#b91c1c",
  },
  {
    id: "whale-evolution",
    title: { en: "Whales Return to the Sea", ru: "Киты возвращаются в море" },
    timeMa: 50,
    description: {
      en: "Basilosaurus and other early whales evolve from terrestrial hoofed mammals within ~10 million years.",
      ru: "Базилозавр и другие ранние киты эволюционируют из наземных копытных млекопитающих за ~10 миллионов лет.",
    },
    type: "innovation",
    color: "#60a5fa",
  },
  {
    id: "hominin-bipedalism",
    title: { en: "Bipedal Hominins", ru: "Двуногое гоминиды" },
    timeMa: 4.2,
    description: {
      en: "Australopithecus walks upright long before large brains evolve, freeing hands for tool use.",
      ru: "Австралопитек ходит прямо задолго до появления большого мозга, освобождая руки для использования орудий.",
    },
    type: "innovation",
    color: "#f472b6",
  },
  {
    id: "homo-sapiens-appears",
    title: { en: "Homo sapiens Appears", ru: "Появление Homo sapiens" },
    timeMa: 0.3,
    description: {
      en: "Anatomically modern humans evolve in Africa and later spread across the globe.",
      ru: "Анатомически современные люди эволюционируют в Африке и затем расселяются по всему миру.",
    },
    type: "innovation",
    color: "#06b6d4",
  },
  {
    id: "megafauna-extinction",
    title: { en: "Quaternary Megafauna Extinction", ru: "Вымирание четвертичной мегафауны" },
    timeMa: 0.05,
    description: {
      en: "Mammoths, giant sloths, and other megafauna vanish — likely due to climate shifts and human hunting.",
      ru: "Мамонты, гигантские ленивцы и другая мегафауна исчезают — вероятно, из-за изменения климата и охоты человека.",
    },
    type: "extinction",
    color: "#64748b",
  },
];
