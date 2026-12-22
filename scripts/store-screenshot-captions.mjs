// Captions for the App Store marketing screenshots, per store locale and shot.
// The keys of CAPTIONS are App Store Connect locale codes, matching the files
// in store/locales/. es-MX reuses es-ES (see SHARED_LOCALES).
//
// Voice rules apply here as in the app: no em dashes, no soft adjectives, and
// every claim must be true of the shipped app. The compositor shrinks a caption
// to fit the frame, but shorter is still better: a caption is read at a glance.
//
// Each caption must describe the part of the screen its frame enlarges (LIFTS in
// generate-store-screenshots.mjs), and shot 1 carries no-guessing, offline and
// no-ads together, because it is the one most people see. Write "no ads while
// you solve", never "ad-free": a sponsored card shows after a finished puzzle.

export const SHOT_NAMES = ["1-game", "2-dark", "3-stats", "4-home", "5-hints", "6-history"];

/** Locales that reuse another locale's screenshots instead of capturing their own. */
export const SHARED_LOCALES = { "es-MX": "es-ES" };

export const CAPTIONS = {
  "en-US": {
    "1-game": ["Sudoku with no guessing", "Works offline. No ads while you solve."],
    "2-dark": ["Light by day, dark by night", "Match your device or pick a theme"],
    "3-stats": ["Build a daily streak", "Best and average times for every level"],
    "4-home": ["Two new puzzles every day", "Plus four levels, from Easy to Expert"],
    "5-hints": ["Stuck? Get a hint", "It fills one cell with the right number"],
    "6-history": ["Look back on past games", "Time, mistakes and hints for each one"],
  },
  "de-DE": {
    "1-game": ["Sudoku ganz ohne Raten", "Offline spielbar. Keine Werbung beim Lösen."],
    "2-dark": ["Tagsüber hell, nachts dunkel", "Wie dein Gerät oder selbst gewählt"],
    "3-stats": ["Bau deine Serie auf", "Bestzeit und Durchschnitt für jede Stufe"],
    "4-home": ["Jeden Tag zwei neue Rätsel", "Dazu vier Stufen von Leicht bis Experte"],
    "5-hints": ["Festgefahren? Hol dir einen Tipp", "Er füllt ein Feld mit der richtigen Zahl"],
    "6-history": ["Deine letzten Spiele im Blick", "Zeit, Fehler und Tipps zu jedem Spiel"],
  },
  "fr-FR": {
    "1-game": ["Le Sudoku sans deviner", "Marche hors ligne. Sans pub pendant que vous jouez."],
    "2-dark": ["Clair le jour, sombre la nuit", "Suivez votre appareil ou choisissez un thème"],
    "3-stats": ["Construisez votre série", "Meilleur temps et temps moyen par niveau"],
    "4-home": ["Deux nouvelles grilles par jour", "Et quatre niveaux, de Facile à Expert"],
    "5-hints": ["Besoin d’un indice\u00a0?", "Il remplit une case avec le bon chiffre"],
    "6-history": ["Revoyez vos parties", "Temps, erreurs et indices pour chacune"],
  },
  "es-ES": {
    "1-game": ["Sudoku sin adivinar", "Funciona sin conexión. Sin anuncios mientras juegas."],
    "2-dark": ["Claro de día, oscuro de noche", "Como tu dispositivo o a tu gusto"],
    "3-stats": ["Haz tu racha diaria", "Mejor tiempo y tiempo medio por nivel"],
    "4-home": ["Dos sudokus nuevos cada día", "Y cuatro niveles, de Fácil a Experto"],
    "5-hints": ["¿Te atascas? Pide una pista", "Rellena una casilla con el número correcto"],
    "6-history": ["Repasa tus partidas", "Tiempo, errores y pistas de cada una"],
  },
  ja: {
    "1-game": ["推測いらずのナンプレ", "オフライン対応。解いている間は広告なし"],
    "2-dark": ["昼はライト、夜はダーク", "端末に合わせるか、好みで選べる"],
    "3-stats": ["毎日の連続記録", "難易度別の最速タイムと平均タイム"],
    "4-home": ["毎日2つの新しいパズル", "初級から超上級まで4つの難易度も"],
    "5-hints": ["困ったらヒント", "マスを1つ、正しい数字で埋めます"],
    "6-history": ["これまでのゲームを振り返る", "タイム、ミス、ヒントをゲームごとに表示"],
  },
};

/**
 * Fonts per locale. Plus Jakarta Sans (assets/store/fonts, OFL) covers the Latin
 * locales; it has no Japanese glyphs, so Japanese uses Hiragino Sans, which
 * ships with macOS.
 */
export const FONTS = {
  default: "Plus Jakarta Sans",
  ja: "Hiragino Sans, Hiragino Kaku Gothic ProN, sans-serif",
};
