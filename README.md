<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PrafullJ0shi/liqbid/main/docs/assets/banner-dark.png">
  <img alt="liqbid: sealed-bid liquidation auctions with encrypted bids and a hidden lot value" src="https://raw.githubusercontent.com/PrafullJ0shi/liqbid/main/docs/assets/banner-light.png">
</picture>

[![live](https://img.shields.io/badge/demo-GitHub_Pages-8C2F1F)](https://prafullj0shi.github.io/liqbid-app/)
[![network](https://img.shields.io/badge/network-Sepolia-8C2F1F)](https://sepolia.etherscan.io)
[![relayer sdk](https://img.shields.io/badge/relayer--sdk-0.4.1-8C2F1F)](https://www.npmjs.com/package/@zama-fhe/relayer-sdk)
[![build step](https://img.shields.io/badge/build_step-none-5E5A54)](index.html)
[![license](https://img.shields.io/badge/license-MIT-5E5A54)](LICENSE)

The web app for **liqbid**, a sealed-bid liquidation auction game on Ethereum Sepolia. Your
bid is encrypted in the browser before it leaves, your chip stack is decrypted only for you,
and the result of each round is decrypted by the threshold key network and checked on chain.

**Play:** https://prafullj0shi.github.io/liqbid-app/ · **Contracts:**
[PrafullJ0shi/liqbid](https://github.com/PrafullJ0shi/liqbid)

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

## What you can do on the page

| Button | What happens |
| --- | --- |
| Connect wallet | asks MetaMask (or any EIP-1193 wallet) for an account and switches to Sepolia |
| Take 1,000 chips | `join()`: an encrypted stack only you can read |
| Show my chips | signs a gas-free decryption request and shows your stack to you alone |
| Encrypt and bid | encrypts the amount with the relayer SDK and calls `bid(handle, proof)` |
| Close and settle | after the deadline: `close`, public decryption of the result, `settle` with the KMS proof |

## Run locally

Any static server works; there is nothing to build. In PowerShell use the same command.

```bash
git clone https://github.com/PrafullJ0shi/liqbid-app
cd liqbid-app
python -m http.server 8000      # open http://localhost:8000
```

Point it at another deployment by editing `contract` in [config.js](config.js).

## Files

```
index.html   page and copy
app.js       wallet, encryption, decryption, contract calls
style.css    one accent, fixed type and spacing scale
config.js    chain id, RPC, contract address
abi.json     LiqBid ABI from the contracts repo
```

Testnet only; chips have no value. Built by Prafull Joshi with AI-assisted coding.
