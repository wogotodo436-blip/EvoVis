import type { AnatomyPart } from "@/types";

/**
 * Anatomical hotspots for the procedural models. Positions are in the same
 * world space as the model builders, so the markers sit on the real organs.
 * The AI GLBs are single meshes; anatomy view intentionally switches to the
 * procedural model where the parts are separate.
 */
const humanAnatomy: AnatomyPart[] = [
  {
    id: "brain",
    position: [0, 1.0, 0],
    color: "#a78bfa",
    label: { en: "Brain", ru: "Мозг" },
    description: {
      en: "Coordinates movement, speech, memory and thought. It uses about 20% of the body's energy.",
      ru: "Координирует движения, речь, память и мышление. Потребляет около 20% энергии тела.",
    },
  },
  {
    id: "skull",
    position: [0, 0.88, 0.02],
    color: "#f8fafc",
    label: { en: "Skull", ru: "Череп" },
    description: {
      en: "A bony case that protects the brain and the sense organs.",
      ru: "Костная коробка, защищающая мозг и органы чувств.",
    },
  },
  {
    id: "heart",
    position: [0.02, 0.32, 0.12],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A four-chambered pump that drives blood through two circulatory loops.",
      ru: "Четырёхкамерный насос, перекачивающий кровь по двум кругам кровообращения.",
    },
  },
  {
    id: "lungs",
    position: [0.14, 0.3, 0.06],
    color: "#f472b6",
    label: { en: "Lungs", ru: "Лёгкие" },
    description: {
      en: "Alveoli exchange oxygen for carbon dioxide across a huge surface.",
      ru: "Альвеолы обменивают кислород на углекислый газ через огромную поверхность.",
    },
  },
  {
    id: "stomach",
    position: [0, -0.02, 0.12],
    color: "#f59e0b",
    label: { en: "Stomach", ru: "Желудок" },
    description: {
      en: "An acidic chamber that begins protein digestion.",
      ru: "Кислая среда желудка начинает переваривание белков.",
    },
  },
  {
    id: "spine",
    position: [0, 0.2, -0.14],
    color: "#e2e8f0",
    label: { en: "Spine", ru: "Позвоночник" },
    description: {
      en: "The vertebral column supports the body and protects the spinal cord.",
      ru: "Позвоночный столб поддерживает тело и защищает спинной мозг.",
    },
  },
];

const anomalocarisAnatomy: AnatomyPart[] = [
  {
    id: "eyes",
    position: [0.48, 0.16, 0.14],
    color: "#67e8f9",
    label: { en: "Compound eyes", ru: "Фасеточные глаза" },
    description: {
      en: "Large stalked compound eyes gave Anomalocaris exceptional vision for hunting.",
      ru: "Крупные стебельчатые фасеточные глаза давали аномалокарису отличное зрение для охоты.",
    },
  },
  {
    id: "appendages",
    position: [0.58, 0, 0],
    color: "#fbbf24",
    label: { en: "Frontal appendages", ru: "Передние конечности" },
    description: {
      en: "Spiny grasping appendages caught and curled prey toward the mouth.",
      ru: "Шипастые хватательные конечности подтягивали добычу ко рту.",
    },
  },
  {
    id: "gut",
    position: [-0.05, 0, 0],
    color: "#f97316",
    label: { en: "Digestive tract", ru: "Пищеварительный тракт" },
    description: {
      en: "A straight gut ran through the segmented body of this Cambrian predator.",
      ru: "Прямой кишечник проходил через сегментированное тело кембрийского хищника.",
    },
  },
  {
    id: "flaps",
    position: [-0.35, 0.05, 0.18],
    color: "#38bdf8",
    label: { en: "Swimming flaps", ru: "Плавательные лопасти" },
    description: {
      en: "Lateral flaps undulated in sequence to propel Anomalocaris through the water.",
      ru: "Боковые лопасти волнообразно двигались, толкая аномалокариса в воде.",
    },
  },
];

const dickinsoniaAnatomy: AnatomyPart[] = [
  {
    id: "body",
    position: [0, 0.08, 0],
    color: "#f0abfc",
    label: { en: "Segmented body", ru: "Сегментированное тело" },
    description: {
      en: "Repeated segments formed a flat oval body with a central axis.",
      ru: "Повторяющиеся сегменты образовывали плоское овальное тело с центральной осью.",
    },
  },
  {
    id: "gut",
    position: [0, 0.1, 0.35],
    color: "#f97316",
    label: { en: "Digestive network", ru: "Пищеварительная сеть" },
    description: {
      en: "A branching internal network likely absorbed nutrients directly from microbial mats.",
      ru: "Ветвящаяся внутренняя сеть, вероятно, всасывала питательные вещества прямо из микробных матов.",
    },
  },
  {
    id: "edge",
    position: [0.45, 0.06, -0.4],
    color: "#c084fc",
    label: { en: "Body margin", ru: "Край тела" },
    description: {
      en: "The thin outer margin undulated slowly as the organism crept over the seafloor.",
      ru: "Тонкий внешний край медленно волнообразно двигался, пока организм полз по дну.",
    },
  },
];

const pikaiaAnatomy: AnatomyPart[] = [
  {
    id: "notochord",
    position: [0, 0.05, 0],
    color: "#a78bfa",
    label: { en: "Notochord", ru: "Хорда" },
    description: {
      en: "A stiff dorsal rod supported the body — the precursor of the vertebrate spine.",
      ru: "Упругий спинной стержень поддерживал тело — предшественник позвоночника.",
    },
  },
  {
    id: "muscles",
    position: [-0.45, 0.02, 0],
    color: "#fbbf24",
    label: { en: "Segmented muscles", ru: "Сегментированные мышцы" },
    description: {
      en: "V-shaped myomeres flexed the body in waves for swimming.",
      ru: "V-образные миомеры волнами сгибали тело при плавании.",
    },
  },
  {
    id: "gill",
    position: [0.55, 0.02, 0.12],
    color: "#38bdf8",
    label: { en: "Gill slits", ru: "Жаберные щели" },
    description: {
      en: "Paired gill slits filtered water and exchanged gases.",
      ru: "Парные жаберные щели фильтровали воду и обеспечивали газообмен.",
    },
  },
  {
    id: "tail",
    position: [-0.9, 0, 0],
    color: "#22d3ee",
    label: { en: "Tail fin", ru: "Хвостовой плавник" },
    description: {
      en: "A small tail fin sculled Pikaia through Cambrian seas.",
      ru: "Небольшой хвостовой плавник двигал пикайю в кембрийских морях.",
    },
  },
];

const tiktaalikAnatomy: AnatomyPart[] = [
  {
    id: "skull",
    position: [1.2, 0.3, 0],
    color: "#f8fafc",
    label: { en: "Flat skull", ru: "Плоский череп" },
    description: {
      en: "A crocodile-like skull carried eyes on top for watching above the water.",
      ru: "Крокодилоподобный череп нёс глаза сверху, чтобы наблюдать над водой.",
    },
  },
  {
    id: "lungs",
    position: [0.35, 0.12, 0.12],
    color: "#f472b6",
    label: { en: "Lungs", ru: "Лёгкие" },
    description: {
      en: "Simple lungs supplemented gills in shallow, oxygen-poor water.",
      ru: "Простые лёгкие дополняли жабры в мелкой воде с низким содержанием кислорода.",
    },
  },
  {
    id: "heart",
    position: [0.5, 0.02, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A powerful heart pushed blood through gills and the beginning of a pulmonary circuit.",
      ru: "Мощное сердце гнало кровь через жабры и зачаток лёгочного круга.",
    },
  },
  {
    id: "fins",
    position: [0.75, -0.55, 0.3],
    color: "#14b8a6",
    label: { en: "Fin-limbs", ru: "Плавники-конечности" },
    description: {
      en: "Stout fin-limbs with wrist bones could prop the body up on land.",
      ru: "Массивные плавники-конечности с зачатками запястных костей позволяли приподниматься на суше.",
    },
  },
];

const dimetrodonAnatomy: AnatomyPart[] = [
  {
    id: "skull",
    position: [1.35, 0.3, 0],
    color: "#f8fafc",
    label: { en: "Skull", ru: "Череп" },
    description: {
      en: "A tall skull with differentiated teeth marked it as an early synapsid.",
      ru: "Высокий череп с дифференцированными зубами выдавал в нём раннего синапсида.",
    },
  },
  {
    id: "sail",
    position: [0.3, 0.8, 0],
    color: "#e11d48",
    label: { en: "Dorsal sail", ru: "Спинной парус" },
    description: {
      en: "Long neural spines supported a sail used for display and thermoregulation.",
      ru: "Длинные остистые отростки поддерживали парус для демонстрации и терморегуляции.",
    },
  },
  {
    id: "lungs",
    position: [0.3, 0.15, 0.15],
    color: "#f472b6",
    label: { en: "Lungs", ru: "Лёгкие" },
    description: {
      en: "Air-filled lungs and a ribcage supported a more active terrestrial life.",
      ru: "Наполненные воздухом лёгкие и грудная клетка поддерживали более активную жизнь на суше.",
    },
  },
  {
    id: "heart",
    position: [0.5, 0.02, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A three-chambered heart improved pressure and oxygen delivery.",
      ru: "Трёхкамерное сердце улучшало давление и доставку кислорода.",
    },
  },
];

const basilosaurusAnatomy: AnatomyPart[] = [
  {
    id: "blowhole",
    position: [1.55, 0.35, 0],
    color: "#38bdf8",
    label: { en: "Blowhole", ru: "Дыхало" },
    description: {
      en: "The nostrils had shifted back on the skull, an early step toward the whale blowhole.",
      ru: "Ноздри сместились назад по черепу — ранний шаг к дыхалу китов.",
    },
  },
  {
    id: "lungs",
    position: [0.55, 0.12, 0],
    color: "#f472b6",
    label: { en: "Lungs", ru: "Лёгкие" },
    description: {
      en: "Large lungs allowed long dives in shallow Eocene seas.",
      ru: "Крупные лёгкие позволяли надолго нырять в мелких морях эоцена.",
    },
  },
  {
    id: "heart",
    position: [0.65, -0.05, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A four-chambered heart powered a fully aquatic, warm-blooded body.",
      ru: "Четырёхкамерное сердце обеспечивало полностью водный теплокровный организм.",
    },
  },
  {
    id: "hindlimbs",
    position: [1.15, -0.5, 0],
    color: "#a78bfa",
    label: { en: "Vestigial hind limbs", ru: "Рудиментарные задние конечности" },
    description: {
      en: "Tiny hind limbs were remnants of the land-dwelling ancestors of whales.",
      ru: "Крошечные задние конечности — остаток наземных предков китов.",
    },
  },
];

const megalodonAnatomy: AnatomyPart[] = [
  {
    id: "teeth",
    position: [1.15, 0.08, 0],
    color: "#f8fafc",
    label: { en: "Serrated teeth", ru: "Зазубренные зубы" },
    description: {
      en: "Rows of serrated teeth up to 18 cm long could shear through large prey.",
      ru: "Ряды зазубренных зубов до 18 см могли разрезать крупную добычу.",
    },
  },
  {
    id: "gills",
    position: [0.6, 0.02, 0.18],
    color: "#38bdf8",
    label: { en: "Gills", ru: "Жабры" },
    description: {
      en: "Five gill slits extracted oxygen from warm Miocene oceans.",
      ru: "Пять жаберных щелей извлекали кислород из тёплых миоценовых океанов.",
    },
  },
  {
    id: "heart",
    position: [0.15, 0.02, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A large two-chambered heart sustained an active apex predator.",
      ru: "Крупное двухкамерное сердце поддерживало активного верховного хищника.",
    },
  },
  {
    id: "liver",
    position: [-0.1, -0.08, 0],
    color: "#f59e0b",
    label: { en: "Liver", ru: "Печень" },
    description: {
      en: "An oil-rich liver provided buoyancy without a swim bladder.",
      ru: "Богатая жиром печень обеспечивала плавучесть без плавательного пузыря.",
    },
  },
];

const stegosaurusAnatomy: AnatomyPart[] = [
  {
    id: "plates",
    position: [0, 0.75, 0],
    color: "#16a34a",
    label: { en: "Back plates", ru: "Спинные пластины" },
    description: {
      en: "Two rows of bony plates may have signalled to mates and regulated heat.",
      ru: "Два ряда костных пластин могли служить для демонстрации и терморегуляции.",
    },
  },
  {
    id: "skull",
    position: [1.35, 0.85, 0],
    color: "#f8fafc",
    label: { en: "Skull", ru: "Череп" },
    description: {
      en: "A small head held a beak for cropping low vegetation.",
      ru: "Небольшая голова с клювом срезала низкую растительность.",
    },
  },
  {
    id: "tail",
    position: [-1.35, 0, 0],
    color: "#fbbf24",
    label: { en: "Tail spikes", ru: "Хвостовые шипы" },
    description: {
      en: "A thagomizer of four spikes made the tail a formidable weapon.",
      ru: "«Тагомайзер» из четырёх шипов превращал хвост в грозное оружие.",
    },
  },
  {
    id: "heart",
    position: [0.4, 0.05, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A four-chambered heart supported a large, active herbivore.",
      ru: "Четырёхкамерное сердце поддерживало крупного активного травоядного.",
    },
  },
];

const triceratopsAnatomy: AnatomyPart[] = [
  {
    id: "frill",
    position: [0.8, 0.7, 0],
    color: "#65a30d",
    label: { en: "Bony frill", ru: "Костный воротник" },
    description: {
      en: "The broad frill protected the neck and served as a display structure.",
      ru: "Широкий воротник защищал шею и служил демонстрационной структурой.",
    },
  },
  {
    id: "horns",
    position: [1.4, 0.8, 0],
    color: "#f8fafc",
    label: { en: "Horns", ru: "Рога" },
    description: {
      en: "Three horns, including brow horns over a metre long, deterred predators.",
      ru: "Три рога, включая надбровные длиной более метра, отпугивали хищников.",
    },
  },
  {
    id: "heart",
    position: [0.4, 0.05, 0],
    color: "#ef4444",
    label: { en: "Heart", ru: "Сердце" },
    description: {
      en: "A powerful heart supplied a heavy ceratopsian body.",
      ru: "Мощное сердце снабжало тяжёлое тело цератопса.",
    },
  },
  {
    id: "lungs",
    position: [0.3, 0.18, 0.18],
    color: "#f472b6",
    label: { en: "Lungs", ru: "Лёгкие" },
    description: {
      en: "Large lungs and air sacs ventilated the massive ribcage.",
      ru: "Крупные лёгкие и воздушные мешки вентилировали массивную грудную клетку.",
    },
  },
];

const meganeuraAnatomy: AnatomyPart[] = [
  {
    id: "wings",
    position: [0, 0.22, 0.14],
    color: "#38bdf8",
    label: { en: "Wings", ru: "Крылья" },
    description: {
      en: "Four membranous wings with dense venation gave Meganeura a 65 cm wingspan.",
      ru: "Четыре перепончатых крыла с густым жилкованием давали меганевре размах до 65 см.",
    },
  },
  {
    id: "eyes",
    position: [0.48, 0.16, 0.14],
    color: "#67e8f9",
    label: { en: "Compound eyes", ru: "Фасеточные глаза" },
    description: {
      en: "Huge compound eyes tracked prey through the Carboniferous air.",
      ru: "Огромные фасеточные глаза отслеживали добычу в воздухе карбона.",
    },
  },
  {
    id: "abdomen",
    position: [-0.7, 0, 0],
    color: "#facc15",
    label: { en: "Segmented abdomen", ru: "Сегментированное брюшко" },
    description: {
      en: "A long segmented abdomen balanced the body in flight.",
      ru: "Длинное сегментированное брюшко уравновешивало тело в полёте.",
    },
  },
  {
    id: "gut",
    position: [-0.1, 0, 0],
    color: "#f97316",
    label: { en: "Digestive tract", ru: "Пищеварительный тракт" },
    description: {
      en: "A straight gut ran through the thorax and abdomen.",
      ru: "Прямой кишечник проходил через грудь и брюшко.",
    },
  },
];

const spongeAnatomy: AnatomyPart[] = [
  {
    id: "pores",
    position: [0.35, 0.2, 0.2],
    color: "#f59e0b",
    label: { en: "Ostia", ru: "Поры" },
    description: {
      en: "Thousands of pores drew water into the sponge's filter system.",
      ru: "Тысячи пор втягивали воду в фильтрационную систему губки.",
    },
  },
  {
    id: "chamber",
    position: [0, 0.1, 0],
    color: "#fbbf24",
    label: { en: "Choanocyte chambers", ru: "Камеры хоаноцитов" },
    description: {
      en: "Collar cells captured food particles from the passing water.",
      ru: "Воротничковые клетки захватывали частицы пищи из проходящей воды.",
    },
  },
  {
    id: "osculum",
    position: [0, 0.8, 0],
    color: "#38bdf8",
    label: { en: "Osculum", ru: "Устье" },
    description: {
      en: "Filtered water left through the large opening at the top.",
      ru: "Отфильтрованная вода выходила через крупное отверстие сверху.",
    },
  },
];

const jellyfishAnatomy: AnatomyPart[] = [
  {
    id: "bell",
    position: [0, 0.8, 0],
    color: "#38bdf8",
    label: { en: "Bell", ru: "Купол" },
    description: {
      en: "The muscular bell pulsed to jet the jellyfish through water.",
      ru: "Мускулистый купол пульсировал, толкая медузу в воде.",
    },
  },
  {
    id: "cavity",
    position: [0, 0.45, 0],
    color: "#a78bfa",
    label: { en: "Gastrovascular cavity", ru: "Гастроваскулярная полость" },
    description: {
      en: "A single opening served as both mouth and anus.",
      ru: "Единственное отверстие служило и ртом, и анусом.",
    },
  },
  {
    id: "tentacles",
    position: [0, -0.4, 0.2],
    color: "#f472b6",
    label: { en: "Tentacles", ru: "Щупальца" },
    description: {
      en: "Cnidocytes on the tentacles fired stinging harpoons into prey.",
      ru: "Книдоциты на щупальцах выстреливали стрекательными гарпунами в добычу.",
    },
  },
];

const choanoflagellateAnatomy: AnatomyPart[] = [
  {
    id: "cell",
    position: [0, 0, 0],
    color: "#c084fc",
    label: { en: "Cell body", ru: "Клеточное тело" },
    description: {
      en: "A single cell with a nucleus and organelles.",
      ru: "Единственная клетка с ядром и органеллами.",
    },
  },
  {
    id: "collar",
    position: [0, 0.45, 0],
    color: "#fbbf24",
    label: { en: "Microvillar collar", ru: "Воротничок из микроворсинок" },
    description: {
      en: "The collar filtered bacteria from the water.",
      ru: "Воротничок фильтровал бактерии из воды.",
    },
  },
  {
    id: "flagellum",
    position: [0, 0.75, 0],
    color: "#22d3ee",
    label: { en: "Flagellum", ru: "Жгутик" },
    description: {
      en: "A single flagellum created the current that brought food to the collar.",
      ru: "Единственный жгутик создавал поток, приносящий пищу к воротничку.",
    },
  },
  {
    id: "nucleus",
    position: [0.1, 0, 0.1],
    color: "#a855f7",
    label: { en: "Nucleus", ru: "Ядро" },
    description: {
      en: "The nucleus held the genome of this close animal relative.",
      ru: "Ядро хранило геном этого близкого родственника животных.",
    },
  },
];

const prototaxitesAnatomy: AnatomyPart[] = [
  {
    id: "trunk",
    position: [0, 0.2, 0],
    color: "#d946ef",
    label: { en: "Trunk-like body", ru: "Стволоподобное тело" },
    description: {
      en: "A towering fruiting body up to eight metres tall.",
      ru: "Возвышающееся плодовое тело высотой до восьми метров.",
    },
  },
  {
    id: "hyphae",
    position: [0.2, -0.4, 0],
    color: "#e879f9",
    label: { en: "Hyphal network", ru: "Гифальная сеть" },
    description: {
      en: "Interwoven hyphae built the trunk and absorbed nutrients.",
      ru: "Переплетённые гифы формировали ствол и всасывали питательные вещества.",
    },
  },
  {
    id: "base",
    position: [0, -1.1, 0],
    color: "#a21caf",
    label: { en: "Root-like base", ru: "Корневидное основание" },
    description: {
      en: "A broad base anchored the giant fungus in early soils.",
      ru: "Широкое основание удерживало гигантский гриб в ранних почвах.",
    },
  },
];

const cooksoniaAnatomy: AnatomyPart[] = [
  {
    id: "stem",
    position: [0, -0.1, 0],
    color: "#84cc16",
    label: { en: "Stem", ru: "Стебель" },
    description: {
      en: "A simple green stem photosynthesised without leaves.",
      ru: "Простой зелёный стебель фотосинтезировал без листьев.",
    },
  },
  {
    id: "sporangia",
    position: [0, 0.75, 0],
    color: "#facc15",
    label: { en: "Sporangia", ru: "Спорангии" },
    description: {
      en: "Round sporangia at the tips released spores into the wind.",
      ru: "Круглые спорангии на концах выпускали споры в воздух.",
    },
  },
  {
    id: "vascular",
    position: [0, 0.2, 0],
    color: "#22c55e",
    label: { en: "Vascular tissue", ru: "Сосудистая ткань" },
    description: {
      en: "Simple water-conducting tissue allowed life out of the water.",
      ru: "Простая водопроводящая ткань позволила жизни выйти из воды.",
    },
  },
];

const ginkgoAnatomy: AnatomyPart[] = [
  {
    id: "leaves",
    position: [0, 0.7, 0],
    color: "#4ade80",
    label: { en: "Fan-shaped leaves", ru: "Веерообразные листья" },
    description: {
      en: "Distinctive fan-shaped leaves have changed little in 200 million years.",
      ru: "Характерные веерообразные листья почти не изменились за 200 млн лет.",
    },
  },
  {
    id: "trunk",
    position: [0, -0.2, 0],
    color: "#a16207",
    label: { en: "Trunk", ru: "Ствол" },
    description: {
      en: "A sturdy trunk can support a tree that lives over a thousand years.",
      ru: "Крепкий ствол выдерживает дерево, живущее более тысячи лет.",
    },
  },
  {
    id: "roots",
    position: [0, -1.2, 0],
    color: "#92400e",
    label: { en: "Roots", ru: "Корни" },
    description: {
      en: "Deep roots anchor the tree and absorb water and minerals.",
      ru: "Глубокие корни удерживают дерево и всасывают воду и минералы.",
    },
  },
];

const stromatoliteAnatomy: AnatomyPart[] = [
  {
    id: "layers",
    position: [0, 0.2, 0],
    color: "#a16207",
    label: { en: "Layered structure", ru: "Слоистая структура" },
    description: {
      en: "Concentric carbonate layers recorded millions of years of microbial growth.",
      ru: "Концентрические карбонатные слои фиксировали миллионы лет роста микробов.",
    },
  },
  {
    id: "mat",
    position: [0, 0.55, 0],
    color: "#22c55e",
    label: { en: "Microbial mat", ru: "Микробный мат" },
    description: {
      en: "Cyanobacterial mats trapped sediment and built each new layer.",
      ru: "Цианобактериальные маты захватывали осадок и создавали новый слой.",
    },
  },
  {
    id: "base",
    position: [0, -0.6, 0],
    color: "#78716c",
    label: { en: "Carbonate base", ru: "Карбонатное основание" },
    description: {
      en: "The dome grew slowly on a shallow, sunlit seafloor.",
      ru: "Купол медленно рос на мелководном, освещённом солнцем дне.",
    },
  },
];

export const anatomyByOrganism: Record<string, AnatomyPart[]> = {
  "homo-sapiens": humanAnatomy,
  "homo-erectus": humanAnatomy,
  neanderthal: humanAnatomy,
  australopithecus: humanAnatomy,
  anomalocaris: anomalocarisAnatomy,
  meganeura: meganeuraAnatomy,
  sponge: spongeAnatomy,
  jellyfish: jellyfishAnatomy,
  choanoflagellate: choanoflagellateAnatomy,
  prototaxites: prototaxitesAnatomy,
  cooksonia: cooksoniaAnatomy,
  ginkgo: ginkgoAnatomy,
  stromatolite: stromatoliteAnatomy,
  dickinsonia: dickinsoniaAnatomy,
  pikaia: pikaiaAnatomy,
  tiktaalik: tiktaalikAnatomy,
  ichthyostega: tiktaalikAnatomy,
  dimetrodon: dimetrodonAnatomy,
  stegosaurus: stegosaurusAnatomy,
  triceratops: triceratopsAnatomy,
  basilosaurus: basilosaurusAnatomy,
  megalodon: megalodonAnatomy,
  tyrannosaurus: [
    {
      id: "skull",
      position: [1.5, 1.0, 0],
      color: "#f8fafc",
      label: { en: "Skull", ru: "Череп" },
      description: {
        en: "A massive skull with powerful jaw muscles and about 60 serrated teeth.",
        ru: "Массивный череп с мощной мускулатурой челюстей и ~60 зубами.",
      },
    },
    {
      id: "jaw",
      position: [1.75, 0.82, 0],
      color: "#fbbf24",
      label: { en: "Jaws", ru: "Челюсти" },
      description: {
        en: "Bite force is estimated at up to 35,000 N — enough to crush bone.",
        ru: "Сила укуса оценивается до 35 000 Н — достаточно, чтобы дробить кости.",
      },
    },
    {
      id: "heart",
      position: [0.42, 0.18, 0.08],
      color: "#ef4444",
      label: { en: "Heart", ru: "Сердце" },
      description: {
        en: "A four-chambered heart supporting an active, fast-moving predator.",
        ru: "Четырёхкамерное сердце активного и быстрого хищника.",
      },
    },
    {
      id: "lungs",
      position: [0.18, 0.34, 0.2],
      color: "#f472b6",
      label: { en: "Lungs", ru: "Лёгкие" },
      description: {
        en: "Bird-like lungs with air sacs gave an efficient one-way airflow.",
        ru: "Лёгкие с воздушными мешками обеспечивали эффективный однонаправленный поток воздуха.",
      },
    },
    {
      id: "tail",
      position: [-1.4, 0.1, 0],
      color: "#f97316",
      label: { en: "Tail", ru: "Хвост" },
      description: {
        en: "A counterbalance and rudder while running.",
        ru: "Противовес и руль во время бега.",
      },
    },
    {
      id: "legs",
      position: [0.42, -0.9, 0.3],
      color: "#f59e0b",
      label: { en: "Hind legs", ru: "Задние лапы" },
      description: {
        en: "Powerful hind limbs with three clawed toes for fast pursuit.",
        ru: "Мощные задние конечности с тремя когтистыми пальцами для быстрого преследования.",
      },
    },
  ],
  trilobite: [
    {
      id: "eye",
      position: [0.78, 0.27, 0.32],
      color: "#22d3ee",
      label: { en: "Compound eye", ru: "Фасеточный глаз" },
      description: {
        en: "Calcite lenses gave a wide field of view and detected motion.",
        ru: "Кальцитовые линзы давали широкий обзор и позволяли замечать движение.",
      },
    },
    {
      id: "glabella",
      position: [0.95, 0.17, 0],
      color: "#f97316",
      label: { en: "Glabella", ru: "Глабель" },
      description: {
        en: "The central head lobe above the stomach.",
        ru: "Центральная лопасть головного щита над желудком.",
      },
    },
    {
      id: "gut",
      position: [0, 0.05, -0.15],
      color: "#f59e0b",
      label: { en: "Gut", ru: "Кишечник" },
      description: {
        en: "A digestive tract running the length of the body.",
        ru: "Пищеварительный тракт, идущий вдоль всего тела.",
      },
    },
    {
      id: "legs",
      position: [0, -0.18, 0.35],
      color: "#a3e635",
      label: { en: "Walking legs", ru: "Ножки" },
      description: {
        en: "Paired limbs under the shell moved the animal over the seafloor.",
        ru: "Парные конечности под панцирем помогали передвигаться по морскому дну.",
      },
    },
  ],
  mammoth: [
    {
      id: "trunk",
      position: [1.55, 0.1, 0],
      color: "#f59e0b",
      label: { en: "Trunk", ru: "Хобот" },
      description: {
        en: "A fused nose and upper lip with tens of thousands of muscle units.",
        ru: "Сросшиеся нос и верхняя губа с десятками тысяч мышечных единиц.",
      },
    },
    {
      id: "tusk",
      position: [1.9, 0.0, 0.25],
      color: "#f8fafc",
      label: { en: "Tusk", ru: "Бивень" },
      description: {
        en: "A curved ivory tusk that grew throughout the animal's life.",
        ru: "Изогнутый бивень, росший в течение всей жизни животного.",
      },
    },
    {
      id: "heart",
      position: [0.42, 0.2, 0],
      color: "#ef4444",
      label: { en: "Heart", ru: "Сердце" },
      description: {
        en: "A large heart adapted to a cold climate and a huge body.",
        ru: "Крупное сердце, приспособленное к холодному климату и огромному телу.",
      },
    },
    {
      id: "lungs",
      position: [0.2, 0.38, 0.2],
      color: "#f472b6",
      label: { en: "Lungs", ru: "Лёгкие" },
      description: {
        en: "Large lungs and a thick coat helped retain heat in the Ice Age.",
        ru: "Большие лёгкие и густая шерсть помогали удерживать тепло в ледниковье.",
      },
    },
    {
      id: "fur",
      position: [0, 0.5, 0.55],
      color: "#8b5cf6",
      label: { en: "Fur", ru: "Шерсть" },
      description: {
        en: "Dense underfur and long guard hairs formed an insulating coat.",
        ru: "Густой подшёрсток и длинные остевые волосы образовывали тёплый покров.",
      },
    },
  ],
  eukaryote: [
    {
      id: "nucleus",
      position: [-0.16, 0.12, 0.04],
      color: "#a855f7",
      label: { en: "Nucleus", ru: "Ядро" },
      description: {
        en: "Stores DNA and controls protein synthesis; the nucleolus builds ribosomes.",
        ru: "Хранит ДНК и управляет синтезом белков; ядрышко собирает рибосомы.",
      },
    },
    {
      id: "mitochondrion",
      position: [0.46, 0.28, 0.22],
      color: "#f472b6",
      label: { en: "Mitochondrion", ru: "Митохондрия" },
      description: {
        en: "Produces ATP through aerobic respiration; has its own DNA.",
        ru: "Вырабатывает АТФ в ходе аэробного дыхания; имеет собственную ДНК.",
      },
    },
    {
      id: "er",
      position: [0.1, 0.05, 0.4],
      color: "#2dd4bf",
      label: { en: "Endoplasmic reticulum", ru: "ЭПС" },
      description: {
        en: "A folded membrane network for protein and lipid synthesis.",
        ru: "Складчатая сеть мембран для синтеза белков и липидов.",
      },
    },
    {
      id: "golgi",
      position: [0.24, -0.34, 0.4],
      color: "#fda4af",
      label: { en: "Golgi apparatus", ru: "Аппарат Гольджи" },
      description: {
        en: "Sorts, modifies and packages proteins for transport.",
        ru: "Сортирует, модифицирует и упаковывает белки для транспорта.",
      },
    },
    {
      id: "membrane",
      position: [0.6, 0.6, 0.5],
      color: "#38bdf8",
      label: { en: "Membrane", ru: "Мембрана" },
      description: {
        en: "A phospholipid bilayer with cilia that sense and move the cell.",
        ru: "Фосфолипидный бислой с ресничками, которые воспринимают среду и двигают клетку.",
      },
    },
  ],
  cyanobacteria: [
    {
      id: "nucleoid",
      position: [0.15, 0, 0],
      color: "#a78bfa",
      label: { en: "Nucleoid", ru: "Нуклеоид" },
      description: {
        en: "Circular DNA concentrated in the nucleoid region; no nucleus.",
        ru: "Кольцевая ДНК, сосредоточенная в области нуклеоида; ядра нет.",
      },
    },
    {
      id: "thylakoid",
      position: [0.2, 0.15, 0.2],
      color: "#22c55e",
      label: { en: "Thylakoids", ru: "Тилакоиды" },
      description: {
        en: "Folded membranes where oxygenic photosynthesis takes place.",
        ru: "Складчатые мембраны, где идёт кислородный фотосинтез.",
      },
    },
    {
      id: "membrane",
      position: [0, 0, 0.45],
      color: "#38bdf8",
      label: { en: "Cell envelope", ru: "Клеточная стенка" },
      description: {
        en: "Membrane, pili and a mucilage sheath that holds colonies together.",
        ru: "Мембрана, пили и муцилагиновый чехол, скрепляющий колонии.",
      },
    },
    {
      id: "flagellum",
      position: [-1.2, 0, 0],
      color: "#fbbf24",
      label: { en: "Flagellum", ru: "Жгутик" },
      description: {
        en: "A rotating filament that propels the cell through water.",
        ru: "Вращающаяся нить, которая двигает клетку в воде.",
      },
    },
  ],
  methanogen: [
    {
      id: "s-layer",
      position: [0, 0, 0.95],
      color: "#dc2626",
      label: { en: "S-layer", ru: "S-слой" },
      description: {
        en: "A crystalline protein shell protecting the cell from extreme conditions.",
        ru: "Кристаллическая белковая оболочка, защищающая клетку от экстремальных условий.",
      },
    },
    {
      id: "archaella",
      position: [0.35, 1.1, -0.1],
      color: "#67e8f9",
      label: { en: "Archaella", ru: "Археллы" },
      description: {
        en: "Archaeal flagella that rotate to swim through anaerobic environments.",
        ru: "Архейские жгутики, вращение которых обеспечивает плавание в анаэробной среде.",
      },
    },
    {
      id: "cytoplasm",
      position: [0, 0, 0],
      color: "#f59e0b",
      label: { en: "Cytoplasm", ru: "Цитоплазма" },
      description: {
        en: "Anaerobic metabolism here produces methane from CO₂ and hydrogen.",
        ru: "Анаэробный метаболизм здесь производит метан из CO₂ и водорода.",
      },
    },
    {
      id: "membrane",
      position: [0.7, 0.5, 0],
      color: "#38bdf8",
      label: { en: "Membrane", ru: "Мембрана" },
      description: {
        en: "Ether-linked lipid membrane, unusually stable at high temperatures.",
        ru: "Мембрана с эфирными липидами, необычно устойчивая к высоким температурам.",
      },
    },
  ],
  dunkleosteus: [
    {
      id: "skull",
      position: [1.4, 0.2, 0],
      color: "#f8fafc",
      label: { en: "Head armor", ru: "Головной панцирь" },
      description: {
        en: "Bony plates protected the head of this Devonian placoderm.",
        ru: "Костные пластины защищали голову этого девонского панцирника.",
      },
    },
    {
      id: "jaw",
      position: [1.75, 0.05, 0],
      color: "#fbbf24",
      label: { en: "Jaw plates", ru: "Челюстные пластины" },
      description: {
        en: "Self-sharpening bony plates instead of teeth delivered a powerful bite.",
        ru: "Самозатачивающиеся костные пластины вместо зубов давали мощный укус.",
      },
    },
    {
      id: "gills",
      position: [0.55, 0.05, 0.18],
      color: "#38bdf8",
      label: { en: "Gills", ru: "Жабры" },
      description: {
        en: "Gill arches extracted oxygen from the Devonian seas.",
        ru: "Жаберные дуги извлекали кислород из девонских морей.",
      },
    },
    {
      id: "heart",
      position: [0.1, 0.05, 0],
      color: "#ef4444",
      label: { en: "Heart", ru: "Сердце" },
      description: {
        en: "A two-chambered fish heart powered an ambush predator.",
        ru: "Двухкамерное сердце рыбы обеспечивало хищника-засадчика.",
      },
    },
    {
      id: "tail",
      position: [-1.8, 0.05, 0],
      color: "#0ea5e9",
      label: { en: "Tail", ru: "Хвост" },
      description: {
        en: "A powerful tail produced short bursts of speed.",
        ru: "Мощный хвост давал короткие рывки скорости.",
      },
    },
  ],
  archaeopteryx: [
    {
      id: "wing",
      position: [0, 0.2, 0.5],
      color: "#eab308",
      label: { en: "Wing", ru: "Крыло" },
      description: {
        en: "Asymmetric flight feathers supported gliding and short flights.",
        ru: "Асимметричные лётные перья обеспечивали планирование и короткие полёты.",
      },
    },
    {
      id: "lungs",
      position: [0, 0.1, 0],
      color: "#f472b6",
      label: { en: "Lungs", ru: "Лёгкие" },
      description: {
        en: "Lungs and air sacs delivered a steady oxygen supply.",
        ru: "Лёгкие и воздушные мешки обеспечивали постоянное поступление кислорода.",
      },
    },
    {
      id: "teeth",
      position: [1.15, 0.38, 0],
      color: "#f8fafc",
      label: { en: "Teeth", ru: "Зубы" },
      description: {
        en: "Toothed jaws reveal its dinosaur ancestry, unlike modern birds.",
        ru: "Зубастые челюсти выдают динозавровое происхождение, в отличие от современных птиц.",
      },
    },
    {
      id: "tail",
      position: [-1.2, 0, 0],
      color: "#f97316",
      label: { en: "Tail", ru: "Хвост" },
      description: {
        en: "A long bony tail with feathers acted as a stabiliser.",
        ru: "Длинный костный хвост с перьями служил стабилизатором.",
      },
    },
  ],
};
// Reuse matching procedural anatomy for the new Rodin taxa.
anatomyByOrganism.lystrosaurus = dimetrodonAnatomy;
anatomyByOrganism.coelophysis = anatomyByOrganism.tyrannosaurus;
anatomyByOrganism.smilodon = anatomyByOrganism.mammoth;
anatomyByOrganism.uintatherium = anatomyByOrganism.mammoth;
anatomyByOrganism.paraceratherium = anatomyByOrganism.mammoth;
anatomyByOrganism.plesiadapis = anatomyByOrganism.mammoth;
anatomyByOrganism.arthropleura = anomalocarisAnatomy;
anatomyByOrganism["jawless-fish"] = anatomyByOrganism.dunkleosteus;
anatomyByOrganism.luca = anatomyByOrganism.methanogen;
