import { TreeNode, EvolutionStage } from "@/types";

/**
 * Simplified but scientifically sound phylogenetic tree of life.
 * Every leaf references an organism from organisms.ts.
 */
export const evolutionTree: TreeNode = {
  id: "root",
  name: { en: "Life", ru: "Жизнь" },
  organismId: "luca",
  children: [
    {
      id: "bacteria",
      name: { en: "Bacteria", ru: "Бактерии" },
      organismId: "cyanobacteria",
      children: [
        {
          id: "cyanobacteria-node",
          name: { en: "Cyanobacteria", ru: "Цианобактерии" },
          organismId: "cyanobacteria",
        },
        {
          id: "stromatolite-node",
          name: { en: "Stromatolites", ru: "Строматолиты" },
          organismId: "stromatolite",
        },
      ],
    },
    {
      id: "archaea",
      name: { en: "Archaea", ru: "Археи" },
      organismId: "methanogen",
      children: [
        {
          id: "euryarchaeota-node",
          name: { en: "Methanogens", ru: "Метаногены" },
          organismId: "methanogen",
        },
      ],
    },
    {
      id: "eukaryota",
      name: { en: "Eukaryota", ru: "Эукариоты" },
      organismId: "eukaryote",
      children: [
        {
          id: "protista",
          name: { en: "Protists", ru: "Простейшие" },
          organismId: "choanoflagellate",
          children: [
            {
              id: "choanoflagellate-node",
              name: { en: "Choanoflagellates", ru: "Воротничковые жгутиконосцы" },
              organismId: "choanoflagellate",
            },
          ],
        },
        {
          id: "fungi",
          name: { en: "Fungi", ru: "Грибы" },
          organismId: "prototaxites",
          children: [
            {
              id: "prototaxites-node",
              name: { en: "Prototaxites", ru: "Прототаксит" },
              organismId: "prototaxites",
            },
          ],
        },
        {
          id: "plantae",
          name: { en: "Plants", ru: "Растения" },
          organismId: "cooksonia",
          children: [
            {
              id: "cooksonia-node",
              name: { en: "Cooksonia", ru: "Куксония" },
              organismId: "cooksonia",
            },
            {
              id: "ginkgo-node",
              name: { en: "Ginkgo", ru: "Гинкго" },
              organismId: "ginkgo",
            },
          ],
        },
        {
          id: "animalia",
          name: { en: "Animals", ru: "Животные" },
          organismId: "sponge",
          children: [
            {
              id: "porifera",
              name: { en: "Sponges", ru: "Губки" },
              organismId: "sponge",
            },
            {
              id: "cnidaria",
              name: { en: "Cnidarians", ru: "Стрекающие" },
              organismId: "jellyfish",
              children: [
                {
                  id: "jellyfish-node",
                  name: { en: "Jellyfish", ru: "Медузы" },
                  organismId: "jellyfish",
                },
              ],
            },
            {
              id: "ediacaran-biota",
              name: { en: "Ediacaran biota", ru: "Эдиакарская биота" },
              organismId: "dickinsonia",
              children: [
                {
                  id: "dickinsonia-node",
                  name: { en: "Dickinsonia", ru: "Дикинсония" },
                  organismId: "dickinsonia",
                },
              ],
            },
            {
              id: "protostomia",
              name: { en: "Protostomes", ru: "Первичноротые" },
              organismId: "trilobite",
              children: [
                {
                  id: "arthropoda",
                  name: { en: "Arthropods", ru: "Членистоногие" },
                  organismId: "trilobite",
                  children: [
                    {
                      id: "trilobite-node",
                      name: { en: "Trilobites", ru: "Трилобиты" },
                      organismId: "trilobite",
                    },
                    {
                      id: "anomalocaris-node",
                      name: { en: "Anomalocaris", ru: "Аномалокарис" },
                      organismId: "anomalocaris",
                    },
                    {
                      id: "insecta",
                      name: { en: "Insects", ru: "Насекомые" },
                      organismId: "meganeura",
                    },
                    {
                      id: "myriapoda",
                      name: { en: "Myriapods", ru: "Многоножки" },
                      organismId: "arthropleura",
                      children: [
                        {
                          id: "arthropleura-node",
                          name: { en: "Arthropleura", ru: "Артроплевра" },
                          organismId: "arthropleura",
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              id: "deuterostomia",
              name: { en: "Deuterostomes", ru: "Вторичноротые" },
              organismId: "jawless-fish",
              children: [
                {
                  id: "chordata",
                  name: { en: "Chordates", ru: "Хордовые" },
                  organismId: "jawless-fish",
                  children: [
                    {
                      id: "pikaia-node",
                      name: { en: "Pikaia", ru: "Пикайя" },
                      organismId: "pikaia",
                    },
                    {
                      id: "vertebrata",
                      name: { en: "Vertebrates", ru: "Позвоночные" },
                      organismId: "jawless-fish",
                      children: [
                        {
                          id: "gnathostomata",
                          name: { en: "Jawed vertebrates", ru: "Челюстноротые" },
                          organismId: "dunkleosteus",
                          children: [
                            {
                              id: "chondrichthyes",
                              name: { en: "Cartilaginous fish", ru: "Хрящевые рыбы" },
                              organismId: "megalodon",
                              children: [
                                {
                                  id: "megalodon-node",
                                  name: { en: "Megalodon", ru: "Мегалодон" },
                                  organismId: "megalodon",
                                },
                              ],
                            },
                            {
                              id: "osteichthyes",
                              name: { en: "Bony fish", ru: "Костные рыбы" },
                              organismId: "dunkleosteus",
                              children: [
                                {
                                  id: "sarcopterygii",
                                  name: { en: "Lobe-finned fish", ru: "Лопастепёрые рыбы" },
                                  organismId: "tiktaalik",
                                  children: [
                                    {
                                      id: "tetrapoda",
                                      name: { en: "Tetrapods", ru: "Четвероногие" },
                                      organismId: "tiktaalik",
                                      children: [
                                        {
                                          id: "amphibia",
                                          name: { en: "Amphibians", ru: "Амфибии" },
                                          organismId: "ichthyostega",
                                        },
                                        {
                                          id: "amniota",
                                          name: { en: "Amniotes", ru: "Амниоты" },
                                          organismId: "dimetrodon",
                                          children: [
                                            {
                                              id: "synapsida",
                                              name: { en: "Synapsids", ru: "Синапсиды" },
                                              organismId: "dimetrodon",
                                              children: [
                                                {
                                                  id: "dimetrodon-node",
                                                  name: { en: "Dimetrodon", ru: "Диметродон" },
                                                  organismId: "dimetrodon",
                                                },
                                                {
                                                  id: "therapsida",
                                                  name: { en: "Therapsids", ru: "Терапсиды" },
                                                  organismId: "lystrosaurus",
                                                  children: [
                                                    {
                                                      id: "dicynodontia",
                                                      name: { en: "Dicynodonts", ru: "Дицинодонты" },
                                                      organismId: "lystrosaurus",
                                                      children: [
                                                        {
                                                          id: "lystrosaurus-node",
                                                          name: { en: "Lystrosaurus", ru: "Листрозавр" },
                                                          organismId: "lystrosaurus",
                                                        },
                                                      ],
                                                    },
                                                    {
                                                      id: "cynodontia",
                                                      name: { en: "Cynodonts", ru: "Цинодонты" },
                                                      organismId: "mammoth",
                                                      children: [
                                                        {
                                                          id: "mammaliaformes",
                                                          name: { en: "Mammaliaformes", ru: "Маммалиформы" },
                                                          organismId: "mammoth",
                                                          children: [
                                                            {
                                                              id: "mammalia",
                                                              name: { en: "Mammals", ru: "Млекопитающие" },
                                                              organismId: "mammoth",
                                                              children: [
                                                                {
                                                                  id: "cetacea",
                                                                  name: { en: "Whales", ru: "Китообразные" },
                                                                  organismId: "basilosaurus",
                                                                },
                                                                {
                                                                  id: "laurasiatheria",
                                                                  name: { en: "Laurasiatherians", ru: "Лавразиатерии" },
                                                                  organismId: "smilodon",
                                                                  children: [
                                                                    {
                                                                      id: "uintatherium-node",
                                                                      name: { en: "Uintatherium", ru: "Уинтатерий" },
                                                                      organismId: "uintatherium",
                                                                    },
                                                                    {
                                                                      id: "paraceratherium-node",
                                                                      name: { en: "Paraceratherium", ru: "Парацератерий" },
                                                                      organismId: "paraceratherium",
                                                                    },
                                                                    {
                                                                      id: "smilodon-node",
                                                                      name: { en: "Smilodon", ru: "Смилодон" },
                                                                      organismId: "smilodon",
                                                                    },

                                                                  ],
                                                                },
                                                                {
                                                                  id: "proboscidea",
                                                                  name: { en: "Proboscideans", ru: "Хоботные" },
                                                                  organismId: "mammoth",
                                                                },
                                                                {
                                                                  id: "primates",
                                                                  name: { en: "Primates", ru: "Приматы" },
                                                                  organismId: "australopithecus",
                                                                  children: [
                                                                    {
                                                                      id: "plesiadapis-node",
                                                                      name: { en: "Plesiadapis", ru: "Плезиадапис" },
                                                                      organismId: "plesiadapis",
                                                                    },
                                                                    {
                                                                      id: "hominidae",
                                                                      name: { en: "Hominins", ru: "Гоминиды" },
                                                                      organismId: "australopithecus",
                                                                      children: [
                                                                        {
                                                                          id: "australopithecus-node",
                                                                          name: { en: "Australopithecus", ru: "Австралопитек" },
                                                                          organismId: "australopithecus",
                                                                        },
                                                                        {
                                                                          id: "neanderthal-node",
                                                                          name: { en: "Neanderthals", ru: "Неандертальцы" },
                                                                          organismId: "neanderthal",
                                                                        },
                                                                        {
                                                                          id: "homo-erectus-node",
                                                                          name: { en: "Homo erectus", ru: "Человек прямоходящий" },
                                                                          organismId: "homo-erectus",
                                                                        },
                                                                        {
                                                                          id: "sapiens-node",
                                                                          name: { en: "Homo sapiens", ru: "Homo sapiens" },
                                                                          organismId: "homo-sapiens",
                                                                        },
                                                                      ],
                                                                    },
                                                                  ],
                                                                },
                                                              ],
                                                            },
                                                          ],
                                                        },
                                                      ],
                                                    },
                                                  ],
                                                },
                                              ],
                                            },
                                            {
                                              id: "sauropsida",
                                              name: { en: "Sauropsids", ru: "Завропсиды" },
                                              organismId: "tyrannosaurus",
                                              children: [
                                                {
                                                  id: "dinosauria",
                                                  name: { en: "Dinosaurs", ru: "Динозавры" },
                                                  organismId: "tyrannosaurus",
                                                  children: [
                                                    {
                                                      id: "theropoda",
                                                      name: { en: "Theropods", ru: "Тероподы" },
                                                      organismId: "tyrannosaurus",
                                                      children: [
                                                        {
                                                          id: "coelophysis-node",
                                                          name: { en: "Coelophysis", ru: "Целофизис" },
                                                          organismId: "coelophysis",
                                                        },
                                                        {
                                                          id: "tyrannosaurus-node",
                                                          name: { en: "Tyrannosaurus", ru: "Тираннозавр" },
                                                          organismId: "tyrannosaurus",
                                                        },
                                                        {
                                                          id: "aves",
                                                          name: { en: "Birds", ru: "Птицы" },
                                                          organismId: "archaeopteryx",
                                                        },
                                                      ],
                                                    },
                                                    {
                                                      id: "ornithischia",
                                                      name: { en: "Ornithischians", ru: "Птицетазовые" },
                                                      organismId: "stegosaurus",
                                                      children: [
                                                        {
                                                          id: "stegosaurus-node",
                                                          name: { en: "Stegosaurus", ru: "Стегозавр" },
                                                          organismId: "stegosaurus",
                                                        },
                                                        {
                                                          id: "triceratops-node",
                                                          name: { en: "Triceratops", ru: "Трицератопс" },
                                                          organismId: "triceratops",
                                                        },

                                                      ],
                                                    },

                                                  ],
                                                },
                                              ],
                                            },
                                          ],
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/**
 * Geological stages from the Hadean to the Holocene. Eons, periods and
 * Cenozoic epochs are flat, non-overlapping rows so each stage maps to exactly
 * one range in the timeline.
 */
export const evolutionStages: EvolutionStage[] = [
  {
    id: "hadean",
    title: { en: "Hadean", ru: "Катархей" },
    startMa: 4600,
    endMa: 4000,
    description: {
      en: "Formation of Earth, the first oceans, and the emergence of self-replicating molecular systems leading to LUCA.",
      ru: "Формирование Земли, первые океаны и появление самовоспроизводящихся молекулярных систем, приведших к ПУЖЖ.",
    },
    organismIds: ["luca"],
    color: "#7f1d1d",
    rank: "eon",
  },
  {
    id: "archean",
    title: { en: "Archean", ru: "Архей" },
    startMa: 4000,
    endMa: 2500,
    description: {
      en: "Prokaryotes dominate. Archaea diversify in extreme environments; cyanobacteria begin oxygenic photosynthesis.",
      ru: "Доминирование прокариот. Археи разнообразятся в экстремальных средах; цианобактерии начинают кислородный фотосинтез.",
    },
    organismIds: ["methanogen", "cyanobacteria", "stromatolite"],
    color: "#991b1b",
    rank: "eon",
  },
  {
    id: "proterozoic",
    title: { en: "Proterozoic", ru: "Протерозой" },
    startMa: 2500,
    endMa: 635,
    description: {
      en: "Eukaryotes appear, oxygen levels rise, and the first multicellular organisms — sponges and simple animals — set the stage for complex life.",
      ru: "Появляются эукариоты, растёт уровень кислорода, а первые многоклеточные организмы — губки и простые животные — готовят почву для сложной жизни.",
    },
    organismIds: ["eukaryote", "choanoflagellate", "sponge", "jellyfish"],
    color: "#7c3aed",
    rank: "eon",
  },
  {
    id: "ediacaran",
    title: { en: "Ediacaran", ru: "Эдиакарий" },
    startMa: 635,
    endMa: 541,
    description: {
      en: "After the Snowball Earth glaciations, the first large soft-bodied organisms — the Ediacaran biota — appear on the seafloor.",
      ru: "После оледенений «Земли-снежка» на морском дне появляются первые крупные мягкотелые организмы — эдиакарская биота.",
    },
    organismIds: ["dickinsonia", "jellyfish"],
    color: "#a21caf",
    rank: "period",
  },
  {
    id: "cambrian",
    title: { en: "Cambrian", ru: "Кембрий" },
    startMa: 541,
    endMa: 485,
    description: {
      en: "The Cambrian explosion: most major animal body plans appear in the fossil record in a burst of evolutionary innovation.",
      ru: "Кембрийский взрыв: большинство основных планов строения животных появляется в летописи за короткий всплеск эволюционных новшеств.",
    },
    organismIds: ["anomalocaris", "trilobite", "pikaia"],
    color: "#b45309",
    rank: "period",
  },
  {
    id: "ordovician",
    title: { en: "Ordovician", ru: "Ордовик" },
    startMa: 485,
    endMa: 444,
    description: {
      en: "Marine life flourishes; the first vertebrates (jawless fish) appear. Ends with the Ordovician–Silurian extinction.",
      ru: "Расцвет морской жизни; появляются первые позвоночные (бесчелюстные рыбы). Завершается ордовикско-силурийским вымиранием.",
    },
    organismIds: ["jawless-fish"],
    color: "#d97706",
    rank: "period",
  },
  {
    id: "silurian",
    title: { en: "Silurian", ru: "Силур" },
    startMa: 444,
    endMa: 419,
    description: {
      en: "The first vascular plants (Cooksonia) colonize land, while giant Prototaxites fungi rise above the early landscape and jawless fish radiate in the seas.",
      ru: "Первые сосудистые растения (куксония) осваивают сушу, над ранним ландшафтом поднимаются гигантские грибы прототакситы, а в морях расцветают бесчелюстные рыбы.",
    },
    organismIds: ["cooksonia", "prototaxites"],
    color: "#65a30d",
    rank: "period",
  },
  {
    id: "devonian",
    title: { en: "Devonian", ru: "Девон" },
    startMa: 419,
    endMa: 359,
    description: {
      en: "The 'Age of Fishes': armored fish, lobe-finned fish, and giant fungi. Tetrapods take the first steps onto land.",
      ru: "«Век рыб»: панцирные и лопастепёрые рыбы, гигантские грибы. Четвероногие делают первые шаги на сушу.",
    },
    organismIds: ["dunkleosteus", "prototaxites", "tiktaalik", "ichthyostega"],
    color: "#0d9488",
    rank: "period",
  },
  {
    id: "carboniferous",
    title: { en: "Carboniferous", ru: "Карбон" },
    startMa: 359,
    endMa: 299,
    description: {
      en: "Vast coal swamps and forests spread worldwide; high atmospheric oxygen supports giant arthropods such as Meganeura and the 2.5-metre Arthropleura.",
      ru: "Огромные угольные болота и леса распространяются по миру; высокое содержание кислорода позволяет гигантским членистоногим вроде меганевры и 2,5-метровой артроплевры.",
    },
    organismIds: ["meganeura", "arthropleura"],
    color: "#15803d",
    rank: "period",
  },
  {
    id: "permian",
    title: { en: "Permian", ru: "Пермь" },
    startMa: 299,
    endMa: 252,
    description: {
      en: "Synapsids like Dimetrodon dominate. The Permian–Triassic extinction — the 'Great Dying' — wipes out ~90% of species, yet Lystrosaurus survives.",
      ru: "Доминируют синапсиды, такие как диметродон. Пермско-триасовое вымирание — «великое вымирание» — уничтожает ~90% видов, но листрозавр выживает.",
    },
    organismIds: ["dimetrodon", "lystrosaurus", "trilobite"],
    color: "#b91c1c",
    rank: "period",
  },
  {
    id: "triassic",
    title: { en: "Triassic", ru: "Триас" },
    startMa: 252,
    endMa: 201,
    description: {
      en: "Life recovers; the first dinosaurs such as Coelophysis, the first mammals and ginkgo trees appear. Ends with the Triassic–Jurassic extinction.",
      ru: "Жизнь восстанавливается; появляются первые динозавры, такие как целофизис, первые млекопитающие и деревья гинкго. Завершается триасово-юрским вымиранием.",
    },
    organismIds: ["ginkgo", "lystrosaurus", "coelophysis"],
    color: "#4d7c0f",
    rank: "period",
  },
  {
    id: "jurassic",
    title: { en: "Jurassic", ru: "Юра" },
    startMa: 201,
    endMa: 145,
    description: {
      en: "Dinosaurs dominate the land: Stegosaurus grazes the fern plains while the first birds (Archaeopteryx) evolve from feathered dinosaurs.",
      ru: "Динозавры доминируют на суше: стегозавр пасётся на равнинах папоротников, а первые птицы (археоптерикс) эволюционируют из оперённых динозавров.",
    },
    organismIds: ["archaeopteryx", "stegosaurus", "ginkgo"],
    color: "#166534",
    rank: "period",
  },
  {
    id: "cretaceous",
    title: { en: "Cretaceous", ru: "Мел" },
    startMa: 145,
    endMa: 66,
    description: {
      en: "Flowering plants appear; Tyrannosaurus and Triceratops share the forests. The Cretaceous–Paleogene extinction ends non-avian dinosaurs.",
      ru: "Появляются цветковые растения; тираннозавр и трицератопс делят леса. Мелово-палеогеновое вымирание кладёт конец не-птичьим динозаврам.",
    },
    organismIds: ["tyrannosaurus", "triceratops"],
    color: "#14532d",
    rank: "period",
  },
  {
    id: "paleocene",
    title: { en: "Paleocene", ru: "Палеоцен" },
    startMa: 66,
    endMa: 56,
    description: {
      en: "Mammals radiate after the K–Pg extinction; the first primate relatives, such as Plesiadapis, appear in the forests.",
      ru: "После мел-палеогенового вымирания млекопитающие переживают расцвет; в лесах появляются первые родственники приматов, например плезиадапис.",
    },
    organismIds: ["plesiadapis"],
    color: "#1e3a8a",
    rank: "epoch",
  },
  {
    id: "eocene",
    title: { en: "Eocene", ru: "Эоцен" },
    startMa: 56,
    endMa: 33.9,
    description: {
      en: "A warm greenhouse world: the first whales return to the sea, while early horses, bats and primates diversify.",
      ru: "Тёплый парниковый мир: первые киты возвращаются в море, а ранние лошади, летучие мыши и приматы разнообразятся.",
    },
    organismIds: ["basilosaurus", "uintatherium"],
    color: "#1d4ed8",
    rank: "epoch",
  },
  {
    id: "oligocene",
    title: { en: "Oligocene", ru: "Олигоцен" },
    startMa: 33.9,
    endMa: 23,
    description: {
      en: "Antarctic ice sheets grow and grasslands spread; giant hornless rhinos such as Paraceratherium roam Asia.",
      ru: "Растут антарктические ледники, распространяются степи; гигантские безрогие носороги, такие как парацератерий, бродят по Азии.",
    },
    organismIds: ["paraceratherium"],
    color: "#0e7490",
    rank: "epoch",
  },
  {
    id: "miocene",
    title: { en: "Miocene", ru: "Миоцен" },
    startMa: 23,
    endMa: 5.33,
    description: {
      en: "Grasslands expand and apes diversify; giant sharks such as Megalodon patrol the oceans.",
      ru: "Расширяются степи, разнообразятся человекообразные обезьяны; океаны патрулируют гигантские акулы, такие как мегалодон.",
    },
    organismIds: ["megalodon"],
    color: "#4338ca",
    rank: "epoch",
  },
  {
    id: "pliocene",
    title: { en: "Pliocene", ru: "Плиоцен" },
    startMa: 5.33,
    endMa: 2.58,
    description: {
      en: "Hominins become bipedal in Africa; global cooling and closing seaways reshape ecosystems.",
      ru: "В Африке гоминиды переходят к прямохождению; глобальное похолодание и закрытие морских проливов перестраивают экосистемы.",
    },
    organismIds: ["australopithecus", "megalodon"],
    color: "#6d28d9",
    rank: "epoch",
  },
  {
    id: "pleistocene",
    title: { en: "Pleistocene", ru: "Плейстоцен" },
    startMa: 2.58,
    endMa: 0.0117,
    description: {
      en: "Ice ages cycle; Homo erectus, Neanderthals and Homo sapiens spread, while mammoths and Smilodon thrive and then vanish.",
      ru: "Ледниковые циклы: расселяются Homo erectus, неандертальцы и Homo sapiens, а мамонты и смилодоны процветают, а затем исчезают.",
    },
    organismIds: ["mammoth", "smilodon", "homo-erectus", "neanderthal", "homo-sapiens"],
    color: "#1e40af",
    rank: "epoch",
  },
  {
    id: "holocene",
    title: { en: "Holocene", ru: "Голоцен" },
    startMa: 0.0117,
    endMa: 0,
    description: {
      en: "The current interglacial: agriculture, cities and civilization emerge, and humans become a planetary force.",
      ru: "Текущее межледниковье: возникают земледелие, города и цивилизация, а человек становится планетарной силой.",
    },
    organismIds: ["homo-sapiens"],
    color: "#0891b2",
    rank: "epoch",
  },
];
