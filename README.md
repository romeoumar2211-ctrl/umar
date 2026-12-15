# Trade With UMAR: email alerts for trades

Ye files bot ko do nayi cheezein deti hain:

1. **Email:** jab bhi bot ko naya trade mile, tumhari email par aata hai (entry, stop loss, take profit, size, risk, "Why this trade" ki wajah).
2. **Link:** email mein "Open this trade in the bot" ka button hota hai. Dabane par bot usi coin ke chart aur backtest ke saath khul jata hai.

Email bhejne ka kaam **GitHub Actions** karta hai (GitHub ke apne server par, har 15 minute baad). Isliye tumhara phone ya computer band ho tab bhi email aati hai. Bot page ko khula rakhne ki zaroorat nahi.

## Files

```
index.html                      <- bot (email link khulne ka code shamil hai)
manifest.json, icon-192.png, icon-512.png   <- pehle wali PWA files
scanner/scan.js                 <- coins scan karke email bhejta hai
scanner/engine.js               <- bot ki strategy ki copy (khud bani hai, haath se mat badlo)
scanner/sent.json               <- yaad rakhta hai kaunsi trade ki email ja chuki
.github/workflows/scan.yml      <- har 15 minute baad scanner chalata hai
```

## Setup (sirf ek baar, lagbhag 10 minute)

### 1. Email service (free)
1. https://resend.com par jao aur **usi email se sign up karo jis par trades chahiye**.
2. **API Keys** -> **Create API Key** -> key copy karo (`re_...` se shuru hoti hai).
3. Free account mein default sender (`onboarding@resend.dev`) se sirf **tumhari apni signup email** par email ja sakti hai. Tumhare liye itna kaafi hai.

### 2. Files GitHub par daalo
1. Apni bot wali repository kholo.
2. Is zip ki saari files upload karo. **Folder wahi rakhna**: `scanner/` aur `.github/workflows/scan.yml`.
3. Agar `.github` folder upload mein nahi aata (kuch computers ise chhupa dete hain), to GitHub par **Add file -> Create new file** dabao, naam mein `.github/workflows/scan.yml` likho (slash likhte hi folder ban jaate hain), aur `scan.yml` ka text paste karo.
4. `index.html` purani ki jagah replace ho jayegi. Agar live bot mein tumne pichhle dino kuch aur badla tha, to pehle mujhe wo file bhejo.

### 3. Secrets (key aur email)
Repository -> **Settings -> Secrets and variables -> Actions -> New repository secret**:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | Resend ki `re_...` key |
| `EMAIL_TO` | tumhari email |

**Key kabhi `index.html` ya kisi aur file mein mat likhna.** Sirf Secrets mein.

### 4. Test
1. Repository ka **Actions** tab kholo. Agar GitHub poochay to **I understand my workflows, enable them** dabao.
2. Left mein **Scan and email trades** -> **Run workflow** -> `Send a test email only` ka tick lagao -> **Run workflow**.
3. 1 minute mein inbox mein "TESTUSDT LONG" ki email aani chahiye (spam folder bhi dekho).
4. Test sahi hai to ab ye khud har 15 minute baad chalega.

## Settings badalna (optional)
Settings -> Secrets and variables -> Actions -> **Variables** tab:

| Variable | Matlab | Default |
|---|---|---|
| `COINS` | scan ke coins, comma se alag | 20 coins |
| `BALANCE` | email mein size ke liye balance | 1000 |
| `RISK_PCT` | risk % | 1 |
| `FEE_PCT` | fees + slippage % | 0.12 |
| `INCLUDE_RUNNING` | `true` likho to wo trades bhi aayengi jinki entry chhoo chuki hai | false |
| `SITE_URL` | agar bot ka link `username.github.io/repo/` nahi hai (custom domain) | khud banta hai |

## Zaroori baatein (sach)
- **GitHub ka schedule thora late ho sakta hai.** "Har 15 minute" ka matlab aksar 15 se 30 minute hota hai. Isliye email mein entry ka price check kar lena.
- **Binance se data:** GitHub ke server America mein hain. Script pehle `data-api.binance.vision` (public data) try karta hai, phir `api.binance.com`. Agar Actions ke log mein "Binance data could not be loaded" aaye, to Binance wahan se block hai. Mujhe wo log bhejo, main doosra data source laga dunga.
- **60 din:** public repository mein 60 din tak koi activity na ho to GitHub schedule band kar deta hai. Actions tab mein dobara **Enable** dabana.
- **Private repository:** private mein free Actions minutes limited hain (2000/month), aur har 15 minute ka scan unse zyada kha jata hai. Public repo mein limit nahi.
- **Strategy badli to:** `scanner/engine.js` bot ki strategy ki copy hai. `index.html` mein strategy badlo to mujhe batao, main engine dobara bana dunga, warna email purani strategy se aayegi.
- Ek hi trade ki email dobara nahi aati (`sent.json` yaad rakhta hai).
- Ye research ke liye hai, financial advice nahi. Trading mein paisa doob sakta hai.
