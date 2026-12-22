import type { Locale } from "./types";

export type ChatStarter = {
  label: string;
  text: string;
  icon?: string;
};


const ICONS = ["🌤", "📊", "💬", "🌙"];
const STARTERS_I18N: Partial<Record<Locale, [string, string][]>> = {
  "es": [
    [
      "Clima en Montreal y tasa USD → CAD",
      "¿Qué clima hace en Montreal y cuánto son 100 USD en CAD?"
    ],
    [
      "Tabla de gastos",
      "tabla de gastos"
    ],
    [
      "SMS «ya voy en camino»",
      "sms ya voy en camino"
    ],
    [
      "Cómo llegar al Louvre",
      "cómo llegar al Louvre"
    ]
  ],
  "pt": [
    [
      "Clima em Montreal e taxa USD → CAD",
      "Qual é o clima em Montreal e quanto são 100 USD em CAD?"
    ],
    [
      "Tabela de despesas",
      "tabela de despesas"
    ],
    [
      "SMS «estou a caminho»",
      "sms estou a caminho"
    ],
    [
      "Como chegar ao Louvre",
      "como chegar ao Louvre"
    ]
  ],
  "de": [
    [
      "Wetter in Montreal und USD → CAD",
      "Wie ist das Wetter in Montreal und wie viel sind 100 USD in CAD?"
    ],
    [
      "Ausgabentabelle",
      "Ausgabentabelle"
    ],
    [
      "SMS „Ich bin unterwegs“",
      "SMS ich bin unterwegs"
    ],
    [
      "Weg zum Louvre",
      "Weg zum Louvre"
    ]
  ],
  "it": [
    [
      "Meteo a Montreal e tasso USD → CAD",
      "Che tempo fa a Montreal e quanto sono 100 USD in CAD?"
    ],
    [
      "Tabella delle spese",
      "tabella spese"
    ],
    [
      "SMS «sto arrivando»",
      "sms sto arrivando"
    ],
    [
      "Indicazioni per il Louvre",
      "indicazioni Louvre"
    ]
  ],
  "ar": [
    [
      "طقس مونتريال وسعر USD → CAD",
      "ما هو الطقس في مونتريال وكم يساوي 100 دولار أمريكي بالدولار الكندي؟"
    ],
    [
      "جدول المصاريف",
      "جدول المصاريف"
    ],
    [
      "رسالة «أنا في الطريق»",
      "رسالة أنا في الطريق"
    ],
    [
      "الاتجاهات إلى اللوفر",
      "الاتجاهات إلى اللوفر"
    ]
  ],
  "zh": [
    [
      "蒙特利尔天气和美元兑加元汇率",
      "蒙特利尔天气怎么样？100 美元等于多少加元？"
    ],
    [
      "支出表",
      "支出表"
    ],
    [
      "短信“我在路上”",
      "发短信说我在路上"
    ],
    [
      "去卢浮宫的路线",
      "去卢浮宫的路线"
    ]
  ],
  "ja": [
    [
      "モントリオールの天気と米ドル→カナダドル",
      "モントリオールの天気と、100米ドルは何カナダドルか教えて"
    ],
    [
      "支出表",
      "支出表"
    ],
    [
      "SMS「今向かっています」",
      "SMS 今向かっています"
    ],
    [
      "ルーヴル美術館への道順",
      "ルーヴル美術館への道順"
    ]
  ],
  "ko": [
    [
      "몬트리올 날씨와 USD → CAD 환율",
      "몬트리올 날씨와 100 USD는 몇 CAD인지 알려줘"
    ],
    [
      "지출 표",
      "지출 표"
    ],
    [
      "문자 “가는 중이야”",
      "문자 가는 중이야"
    ],
    [
      "루브르 가는 길",
      "루브르 가는 길"
    ]
  ],
  "ru": [
    [
      "Погода в Монреале и курс USD → CAD",
      "Какая погода в Монреале и сколько будет 100 USD в CAD?"
    ],
    [
      "Таблица расходов",
      "таблица расходов"
    ],
    [
      "SMS «я уже еду»",
      "sms я уже еду"
    ],
    [
      "Маршрут до Лувра",
      "маршрут до Лувра"
    ]
  ],
  "nl": [
    [
      "Weer in Montreal en koers USD → CAD",
      "Wat is het weer in Montreal en hoeveel is 100 USD in CAD?"
    ],
    [
      "Uitgaventabel",
      "uitgaventabel"
    ],
    [
      "Sms «ik ben onderweg»",
      "sms ik ben onderweg"
    ],
    [
      "Route naar het Louvre",
      "route naar het Louvre"
    ]
  ],
  "tr": [
    [
      "Montreal hava durumu ve USD → CAD",
      "Montreal’de hava nasıl ve 100 USD kaç CAD?"
    ],
    [
      "Harcama tablosu",
      "harcama tablosu"
    ],
    [
      "SMS «yoldayım»",
      "sms yoldayım"
    ],
    [
      "Louvre’a yol tarifi",
      "Louvre yol tarifi"
    ]
  ],
  "hi": [
    [
      "मॉन्ट्रियल का मौसम और USD → CAD",
      "मॉन्ट्रियल में मौसम कैसा है और 100 USD कितने CAD के बराबर हैं?"
    ],
    [
      "खर्च तालिका",
      "खर्च तालिका"
    ],
    [
      "SMS “मैं रास्ते में हूँ”",
      "sms मैं रास्ते में हूँ"
    ],
    [
      "लूव्र का रास्ता",
      "लूव्र का रास्ता"
    ]
  ]
};

export function chatStarters(locale: Locale): ChatStarter[] {
  if (locale === "fr") {
    return [
      { icon: "🌤", label: "Météo à Montréal et taux USD → CAD", text: "Quelle est la météo à Montréal et combien font 100 USD en CAD ?" },
      { icon: "📊", label: "Tableau de dépenses", text: "tableau dépenses" },
      { icon: "💬", label: "SMS « je suis en route »", text: "sms je suis en route" },
      { icon: "🌙", label: "Itinéraire vers le Louvre", text: "itinéraire Louvre" },
    ];
  }
  const extra = STARTERS_I18N[locale];
  if (extra) {
    return extra.map(([label, text], i) => ({ icon: ICONS[i], label, text }));
  }
  return [
    { icon: "🌤", label: "Montreal weather and USD → CAD rate", text: "What is the weather in Montreal and how much is 100 USD in CAD?" },
    { icon: "📊", label: "Expense table", text: "expense table" },
    { icon: "💬", label: "Text “I’m on my way”", text: "text I’m on my way" },
    { icon: "🌙", label: "Directions to the Louvre", text: "directions Louvre" },
  ];
}
