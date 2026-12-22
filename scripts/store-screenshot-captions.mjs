// Captions for the App Store marketing screenshots, per store locale and shot.
// The keys of CAPTIONS are App Store Connect locale codes, matching the files
// in store/locales/. es-MX reuses es-ES (see SHARED_LOCALES).
//
// Voice rules apply here as in the app: no em dashes, no soft adjectives, and
// every claim must be true of the shipped app. The compositor shrinks a caption
// to fit the frame, but shorter is still better: a caption is read at a glance.

export const SHOT_NAMES = ["1-game", "2-dark", "3-stats", "4-home", "5-hints", "6-history"];

/** Locales that reuse another locale's screenshots instead of capturing their own. */
export const SHARED_LOCALES = { "es-MX": "es-ES" };

export const CAPTIONS = {
  "en-US": {
    "1-game": ["Solvable by logic alone", "Classic Sudoku that works offline"],
    "2-dark": ["Easy on the eyes", "Dark mode for late-night solving"],
    "3-stats": ["Build a daily streak", "Track your times and progress"],
    "4-home": ["Pick up where you left off", "Four levels and two daily puzzles"],
    "5-hints": ["A little help when stuck", "Reveal one correct cell and keep solving"],
    "6-history": ["Review recent games", "Filter results and revisit solved boards"],
  },
  "de-DE": {
    "1-game": ["Rein logisch lösbar", "Klassisches Sudoku, das offline funktioniert"],
    "2-dark": ["Schont die Augen", "Dunkles Design für späte Rätselrunden"],
    "3-stats": ["Bau deine Serie auf", "Verfolge deine Zeiten und deinen Fortschritt"],
    "4-home": ["Mach weiter, wo du warst", "Vier Stufen, Tagesrätsel und Tages-Challenge"],
    "5-hints": ["Ein Tipp, wenn du festhängst", "Deckt ein richtiges Feld auf"],
    "6-history": ["Letzte Spiele ansehen", "Ergebnisse filtern und gelöste Spielfelder öffnen"],
  },
  "fr-FR": {
    "1-game": ["Résoluble par la logique", "Le Sudoku classique, même hors ligne"],
    "2-dark": ["Reposant pour les yeux", "Le thème sombre pour jouer le soir"],
    "3-stats": ["Construisez votre série", "Suivez vos temps et vos progrès"],
    "4-home": ["Reprenez où vous en étiez", "Quatre niveaux, la Grille et le Défi du jour"],
    "5-hints": ["Un coup de pouce si besoin", "Révélez une case juste et continuez"],
    "6-history": ["Revoyez vos parties", "Filtrez vos résultats et revoyez vos grilles"],
  },
  "es-ES": {
    "1-game": ["Se resuelve solo con lógica", "Sudoku clásico que funciona sin conexión"],
    "2-dark": ["Descansa la vista", "Modo oscuro para jugar de noche"],
    "3-stats": ["Haz tu racha diaria", "Sigue tus tiempos y tu progreso"],
    "4-home": ["Sigue donde lo dejaste", "Cuatro niveles, el Sudoku y el Desafío del día"],
    "5-hints": ["Una pista si te atascas", "Revela una casilla correcta y sigue jugando"],
    "6-history": ["Revisa tus partidas", "Filtra resultados y vuelve a ver tableros resueltos"],
  },
  ja: {
    "1-game": ["推測なしで解ける", "オフラインで遊べる定番ナンプレ"],
    "2-dark": ["目にやさしい", "夜に遊びやすいダークモード"],
    "3-stats": ["毎日の連続記録", "タイムと進行状況を記録"],
    "4-home": ["続きからすぐ再開", "4つの難易度とデイリーパズル2種"],
    "5-hints": ["困ったらヒント", "正しいマスを1つ表示して続けられる"],
    "6-history": ["最近のゲームを見返す", "結果を絞り込んで、クリアした盤面を見返す"],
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
