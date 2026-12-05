# liqbid-app — design

The web front end for the [liqbid](https://github.com/PrafullJ0shi/liqbid) contract.

- Plain HTML, CSS and one ES module. No build step, so GitHub Pages serves it as is.
- Encryption, user decryption and public decryption run in the browser through the relayer SDK
  (loaded from its CDN); wallet calls through ethers v6 and any EIP-1193 wallet on Sepolia.
- One accent (oxblood `#8C2F1F`, dark `#E08A75`), Instrument Serif for headings, Public Sans for
  text, JetBrains Mono for numbers. Fixed spacing scale 4/8/16/24/40 px. No gradients, glows,
  emoji or card grids.
- The page reads the round from a public RPC every 15 s, so it works before a wallet connects.
