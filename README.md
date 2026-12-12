# Sladké závody

Arkádové závody z pohledu třetí osoby: koťata v autíčkách z dortíků na tratích ze sladkostí.
Pro 1–4 hráče na jednom zařízení (split-screen). Běží v prohlížeči (Three.js, WebGL, Gamepad API),
bez instalace čehokoli dalšího. Cílová zařízení: Lenovo Legion Go S (SteamOS) a telefon.

Projekt je na začátku. Verze 0.1 obsahuje kostru hry s testem zařízení (grafika, ovladače, dotyk).

- [Návrh hry](docs/NAVRH.md) – jízdní model, tratě a zkratky, prostředí, power-upy, split-screen, ovládání, nastavení
- [Plán vývoje](docs/PLAN.md) – milníky, poučení z Hokeje, agenti, nástroje
- [Pokyny pro Claude](CLAUDE.md)

![Zkouška stylu](docs/styl-zkouska.jpg)

## Spuštění

```
python3 server.py 47120
```

a otevřít `http://127.0.0.1:47120/index.html`. Z `file://` se hra nenačte.

## Legion Go S / Steam Deck (SteamOS)

1. Přepni do plochy a v aplikaci Discover nainstaluj Chromium.
2. Stáhni repo (`git clone` nebo ZIP) a ve Steamu přidej `zavody.sh` jako hru mimo Steam.
3. Spusť hru z knihovny v herním režimu. Spouštěč pustí lokální server a Chromium na celou obrazovku.

## Testy

```
node tests/run.js        # logika, bez prohlížeče a bez npm
node tests/browser.js    # načtení hry v prohlížeči (potřebuje Playwright s Chromiem)
```
