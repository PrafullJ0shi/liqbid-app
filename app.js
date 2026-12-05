// liqbid web app: plain ES module, no build step. Uses the relayer SDK (encryption, decryption)
// and ethers v6 from CDNs, and MetaMask (or any EIP-1193 wallet) on Sepolia.
import { CONFIG } from "./config.js";

const $ = (id) => document.getElementById(id);
const log = (msg) => { $("log").textContent = `${new Date().toLocaleTimeString()}  ${msg}\n` + $("log").textContent; };
const PHASES = ["none", "open", "closing", "settled"];

let abi, readProvider, provider, signer, user, game, gameRead, fhe;

async function boot() {
  abi = await (await fetch("abi.json")).json();
  readProvider = new ethers.JsonRpcProvider(CONFIG.rpc, CONFIG.chainId);
  if (CONFIG.contract === ethers.ZeroAddress) {
    log("Contract not deployed yet: the address in config.js is still empty.");
    return;
  }
  gameRead = new ethers.Contract(CONFIG.contract, abi, readProvider);
  $("contract-link").innerHTML = `Contract: <a href="${CONFIG.explorer}/address/${CONFIG.contract}">${CONFIG.contract.slice(0, 10)}…</a>`;
  await refresh();
  setInterval(refresh, 15000);
}

async function ensureFhe() {
  if (fhe) return fhe;
  log("Loading the encryption library (a few MB, first time only)…");
  await window.relayerSDK.initSDK();
  fhe = await window.relayerSDK.createInstance({ ...window.relayerSDK.SepoliaConfig, network: window.ethereum });
  log("Encryption ready.");
  return fhe;
}

async function connect() {
  if (!window.ethereum) { log("No wallet found. Install MetaMask and switch it to Sepolia."); return; }
  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const net = await provider.getNetwork();
  if (Number(net.chainId) !== CONFIG.chainId) {
    try {
      await provider.send("wallet_switchEthereumChain", [{ chainId: "0x" + CONFIG.chainId.toString(16) }]);
      provider = new ethers.BrowserProvider(window.ethereum);
    } catch { log("Please switch your wallet to Sepolia."); return; }
  }
  signer = await provider.getSigner();
  user = await signer.getAddress();
  game = new ethers.Contract(CONFIG.contract, abi, signer);
  $("who").textContent = `Seat: ${user}`;
  $("connect").disabled = true;
  await refresh();
}

async function send(label, fn) {
  try {
    log(`${label}: waiting for your wallet…`);
    const tx = await fn();
    log(`${label}: sent ${tx.hash}`);
    await tx.wait();
    log(`${label}: confirmed. ${CONFIG.explorer}/tx/${tx.hash}`);
    await refresh();
  } catch (e) {
    log(`${label} failed: ${e.shortMessage || e.reason || e.message}`);
  }
}

async function join() { await send("Join", () => game.join()); }

async function placeBid() {
  const amount = Number($("amount").value);
  if (!Number.isInteger(amount) || amount < 1) { log("Enter a whole number of chips."); return; }
  const inst = await ensureFhe();
  log("Encrypting your bid in this browser…");
  const enc = await inst.createEncryptedInput(CONFIG.contract, user).add64(BigInt(amount)).encrypt();
  $("amount").value = "";
  await send("Bid", () => game.bid(enc.handles[0], enc.inputProof));
}

async function revealChips() {
  const inst = await ensureFhe();
  const handle = await gameRead.chipsOf(user);
  if (handle === ethers.ZeroHash) { $("chips").textContent = "chips: take your stack first"; return; }
  const { publicKey, privateKey } = inst.generateKeypair();
  const start = Math.floor(Date.now() / 1000);
  const eip712 = inst.createEIP712(publicKey, [CONFIG.contract], start, 1);
  log("Sign the decryption request (no gas)…");
  const sig = await signer.signTypedData(eip712.domain,
    { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification }, eip712.message);
  const res = await inst.userDecrypt([{ handle, contractAddress: CONFIG.contract }], privateKey, publicKey,
    sig.replace("0x", ""), [CONFIG.contract], user, start, 1);
  $("chips").textContent = `chips: ${res[handle]} (only you can see this)`;
}

async function closeAndSettle() {
  const id = await gameRead.roundCount();
  const info = await gameRead.roundInfo(id);
  if (Number(info.phase) === 1) await send("Close", () => game.close(id));
  const inst = await ensureFhe();
  const h = await gameRead.roundHandles(id);
  log("Asking the key network to decrypt the result…");
  const res = await inst.publicDecrypt([h.highBid, h.leader, h.value]);
  await send("Settle", () => game.settle(id, res.abiEncodedClearValues, res.decryptionProof));
}

async function refresh() {
  if (!gameRead) return;
  const n = Number(await gameRead.roundCount());
  const now = Math.floor(Date.now() / 1000);
  if (n > 0) {
    const r = await gameRead.roundInfo(n);
    $("r-id").textContent = `#${n} (${PHASES[Number(r.phase)]})`;
    $("r-lot").textContent = r.lot;
    const left = Number(r.deadline) - now;
    $("r-deadline").textContent = new Date(Number(r.deadline) * 1000).toLocaleString() + (left > 0 ? ` (${Math.ceil(left / 60)} min left)` : " (closed)");
    $("r-bidders").textContent = r.bidders.toString();
    $("r-value").textContent = Number(r.phase) === 3 ? `${r.value} chips` : "encrypted: between 500 and 1,523 chips";
    const open = Number(r.phase) === 1 && left > 0;
    $("place").disabled = !(user && open);
    $("close").disabled = !(user && (Number(r.phase) === 2 || (Number(r.phase) === 1 && left <= 0)));
  }
  if (user) {
    const joined = await gameRead.joined(user);
    $("join").disabled = joined;
    $("reveal").disabled = !joined;
  }
  const rows = [];
  for (let i = n; i >= 1 && i > n - 10; i--) {
    const r = await gameRead.roundInfo(i);
    if (Number(r.phase) !== 3) continue;
    const pnl = Number(r.value) - Number(r.winningBid);
    const who = r.winner === ethers.ZeroAddress ? "no bids" : `${r.winner.slice(0, 8)}…`;
    rows.push(`<tr><td class="num">#${i}</td><td>${r.lot}</td><td class="num">${who}</td><td class="num">${r.winningBid}</td><td class="num">${r.value}</td><td class="num">${r.winner === ethers.ZeroAddress ? "–" : (pnl >= 0 ? "+" : "") + pnl}</td></tr>`);
  }
  document.querySelector("#history tbody").innerHTML = rows.join("") || `<tr><td colspan="6" class="muted">No settled rounds yet.</td></tr>`;
}

$("connect").onclick = connect;
$("join").onclick = join;
$("place").onclick = placeBid;
$("reveal").onclick = revealChips;
$("close").onclick = closeAndSettle;
boot();
