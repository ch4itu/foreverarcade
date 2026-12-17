// Deploys a program with the upgradeable loader (what `solana program deploy` does): buffer, writes, deploy.
// usage: node deploy.js <rpc> <payer+authority keypair> <program keypair> <file.so>
const fs = require('fs');
const web3 = require('/home/claude/smaran/programs/save-fund/refill/node_modules/@solana/web3.js');
const { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, SYSVAR_RENT_PUBKEY, SYSVAR_CLOCK_PUBKEY, ComputeBudgetProgram } = web3;
const LOADER = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111');
const [rpc, payerFile, progFile, soFile] = process.argv.slice(2);
const kp = f => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(f, 'utf8'))));
// for --upgrade the program may be given as an address (only its address is needed)
const payer = kp(payerFile), prog = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(progFile) ? { publicKey: new PublicKey(progFile) } : kp(progFile), so = fs.readFileSync(soFile);
const c = new Connection(rpc, 'confirmed');
const u32 = v => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const u64 = v => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function sendTx(ixs, signers) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try { return await web3.sendAndConfirmTransaction(c, new Transaction().add(...ixs), signers, { commitment: 'confirmed' }); }
    catch (e) { if (attempt === 4) throw e; await sleep(1500); }
  }
}
process.on('unhandledRejection', e => { console.error('unhandled', e.message); });
(async () => {
  const UPGRADE = process.argv.includes('--upgrade');
  if (!UPGRADE && await c.getAccountInfo(prog.publicKey)) throw new Error('program account already exists: ' + prog.publicKey.toBase58());
  if (so.readUInt32LE(48) !== 3) throw new Error('not an sBPF v3 file (e_flags ' + so.readUInt32LE(48) + ')');
  const before = await c.getBalance(payer.publicKey);
  const buffer = Keypair.generate();
  const bufLen = 37 + so.length;
  await sendTx([SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: buffer.publicKey, lamports: await c.getMinimumBalanceForRentExemption(bufLen), space: bufLen, programId: LOADER }),
    new TransactionInstruction({ programId: LOADER, keys: [{ pubkey: buffer.publicKey, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: false, isWritable: false }], data: u32(0) })],
  [payer, buffer]);
  const CHUNK = 950, jobs = [];
  for (let off = 0; off < so.length; off += CHUNK) jobs.push(off);
  let done = 0;
  for (let i = 0; i < jobs.length; i += 1) {
    await Promise.all(jobs.slice(i, i + 1).map(off => {
      const bytes = so.subarray(off, off + CHUNK);
      return sendTx([new TransactionInstruction({ programId: LOADER, keys: [{ pubkey: buffer.publicKey, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }],
        data: Buffer.concat([u32(1), u32(off), u64(bytes.length), bytes]) })], [payer]).then(() => done++);
    }));
  }
  const written = (await c.getAccountInfo(buffer.publicKey)).data.subarray(37);
  if (!written.equals(so)) throw new Error('buffer does not match the file');
  const [programData] = PublicKey.findProgramAddressSync([prog.publicKey.toBuffer()], LOADER);
  if (UPGRADE) {
    const pd = await c.getAccountInfo(programData);
    const room = pd.data.length - 45;
    const want = Number(process.env.EXTEND_TO || 0);
    if (so.length > room || want > room) {
      const add = Math.max(Math.max(so.length, want) - room, 10240); // the loader refuses an extension under 10 KB
      await sendTx([new TransactionInstruction({ programId: LOADER, keys: [
        { pubkey: programData, isSigner: false, isWritable: true }, { pubkey: prog.publicKey, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, { pubkey: payer.publicKey, isSigner: true, isWritable: true }],
        data: Buffer.concat([u32(6), u32(add)]) })], [payer]);
      console.log(`extended program data by ${add} bytes`);
    }
    await sendTx([ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 }), new TransactionInstruction({ programId: LOADER, keys: [
      { pubkey: programData, isSigner: false, isWritable: true }, { pubkey: prog.publicKey, isSigner: false, isWritable: true },
      { pubkey: buffer.publicKey, isSigner: false, isWritable: true }, { pubkey: payer.publicKey, isSigner: false, isWritable: true },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false }, { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false },
      { pubkey: payer.publicKey, isSigner: true, isWritable: false }], data: u32(3) })], [payer]);
    console.log(`upgraded ${prog.publicKey.toBase58()} (${so.length} bytes), cost ${((before - await c.getBalance(payer.publicKey)) / 1e9).toFixed(4)} SOL`);
    return;
  }
  await sendTx([ComputeBudgetProgram.setComputeUnitLimit({ units: 400000 }),
    SystemProgram.createAccount({ fromPubkey: payer.publicKey, newAccountPubkey: prog.publicKey, lamports: await c.getMinimumBalanceForRentExemption(36), space: 36, programId: LOADER }),
    new TransactionInstruction({ programId: LOADER, keys: [
      { pubkey: payer.publicKey, isSigner: true, isWritable: true }, { pubkey: programData, isSigner: false, isWritable: true },
      { pubkey: prog.publicKey, isSigner: false, isWritable: true }, { pubkey: buffer.publicKey, isSigner: false, isWritable: true },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false }, { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, { pubkey: payer.publicKey, isSigner: true, isWritable: false }],
      data: Buffer.concat([u32(2), u64(so.length)]) })], [payer, prog]);
  console.log(`deployed ${prog.publicKey.toBase58()} (${so.length} bytes, ${jobs.length} writes), cost ${((before - await c.getBalance(payer.publicKey)) / 1e9).toFixed(4)} SOL`);
})().catch(e => { console.error('FAILED', e.message, (e.logs || []).slice(-5).join('\n')); process.exit(1); });
