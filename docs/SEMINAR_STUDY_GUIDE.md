# Seminar study guide: the whole project, from skim to detail

Written 7 Dec 2026 for the Phase 3 seminar (due 10 Dec). Read it top to bottom.
Level 0 takes 30 seconds, Level 1 takes 5 minutes, Level 2 is the slow walk.
Each Level 2 lesson ends with a "check yourself" question. If you can answer it out
loud without looking, move on. If not, read the lesson once more.
Every number here is from the final report (`report/latex/overleaf_upload/main.tex`).
For single words you do not know, use the glossary in `docs/LEARN.md` Part 1.12.

The slides follow the same order as Level 2, so learning this guide is also
rehearsing the talk. Slide numbers are given in brackets, like [S5].

---

## Level 0: the project in 30 seconds

ML-DSA is the new signature standard that quantum computers cannot break. Companies
want to split one ML-DSA key between several machines, so that no single machine
holds the whole key. NIST asked for such designs and four were proposed. We built a
testing tool that plays the attacker and counts how many signatures it needs to steal
the key. Our main target was TALUS, which protects itself by allowing only about 8,000
signatures per key. Our best attack needs about 70,000. So TALUS is safe, but by a much
smaller margin than people thought. On the way we found a mistake in Mithril's proof
and a full key leak in an older design by Kao.

If you remember only one sentence: **"The TALUS cap holds, but only by about 3 bits,
not the 15 bits that the old attack suggested."**

---

## Level 1: the skim (5 minutes)

Ten steps. Each one is a single idea.

1. **Signatures.** A signature proves who sent a message. RSA and ECDSA will fall to
   quantum computers, so NIST standardised ML-DSA (FIPS 204).
2. **How ML-DSA hides the key.** The signer mixes the secret with fresh random noise:
   `z = y + c·s1`. If the result could give away the secret, it throws it away and tries
   again. This "throw away and retry" is called **rejection sampling**.
3. **Threshold signing.** Split the key into shares so that any T of N machines can sign
   together and fewer than T learn nothing.
4. **Why that is hard for ML-DSA.** Rejection and rounding both need the whole secret,
   and the shares of a small number are not small. Old tricks from RSA and elliptic
   curves do not carry over.
5. **The NIST call.** Four designs produce normal ML-DSA signatures: Mithril, Quorus,
   Trilithium and TALUS.
6. **How designs break.** Either they publish something like `A·x` (easy to undo, so `x`
   leaks), or every signature leaks one noisy equation about the secret (enough of them
   reveal it).
7. **TALUS.** Its first version was broken in July 2026 by Niot in both ways. The new
   version (v0.22) fixed the first leak and handles the second with a **cap**: change the
   key after about 2^13 = 8,192 signatures.
8. **Our question (P1).** Is the cap low enough? The old attack (least squares) needs about
   2^28 signatures, which makes the cap look very safe. But a smarter attacker might
   need far fewer.
9. **Our tool and result.** We built a harness (our own ML-DSA plus attack estimators).
   Our best estimator uses the sharp edges of the noise and then an integer search. It
   needs about 2^16.1 signatures. That is about 50,000 times fewer than least squares,
   but still about 3 bits (about 8 to 11 times) above the cap. **No break, thin margin.**
10. **Side findings.** Mithril's proof only covers 2^26 to 2^37 signatures, not the 2^50
    it claims (a proof error, not an attack). Kao's P2 mode leaks the key from one
    signature. Small text errors in Quorus and Trilithium.

---

## Level 2: step by step

### Lesson 1. What a "bit" of margin means [S2, S11]

We count signatures in powers of two. `2^13` means 8,192. `2^16` means 65,536.
Each extra "bit" doubles the number.

- 1 bit more = 2 times more signatures
- 3 bits more = 2·2·2 = 8 times more
- 3.5 bits more is about 11 times more

So "our attack is 3.1 bits above the cap" means "our attack needs about 8.6 times more
signatures than TALUS ever allows with one key". That is why it is not a break.

**Check yourself:** the cap is 2^13 and we need 2^16.1. How many times more is that?
(Answer: 2^3.1, about 8.6 times.)

### Lesson 2. Why ML-DSA at all [S3]

A digital signature has a private key (only you have it) and a public key (everyone has
it). You sign with the private key, and anyone checks with the public key. RSA and
ECDSA rely on maths problems that a big quantum computer solves quickly. ML-DSA relies
on **lattice** problems (Module-LWE and Module-SIS). Nobody knows a fast quantum attack
on those. NIST made ML-DSA a standard in 2024 as FIPS 204. It grew out of a scheme
called CRYSTALS-Dilithium.

**Check yourself:** why can't we just keep using ECDSA? (Quantum computers break it.)

### Lesson 3. How ML-DSA signs, in pictures [S4]

The objects are polynomials with 256 coefficients, with all maths done modulo a prime
q = 8,380,417. Think of each one as a list of 256 numbers.

- Secret key: two short vectors `s1`, `s2`. "Short" means every number is tiny, like −2..2.
- Public key: `t = A·s1 + s2`. `A` is a public matrix. Adding the small noise `s2` is what
  makes `t` hard to undo. This is "learning with errors".
- To sign: pick a random nonce `y` (big numbers, up to γ1). Compute `w = A·y`, keep its
  high bits `w1`, and hash the message with `w1` to get the challenge `c`. `c` is a
  polynomial with only τ entries equal to +1 or −1 (τ = 39 for ML-DSA-44).
- Answer: `z = y + c·s1`.

**The box picture (the key idea of the whole project).** `y` is a random point in a box
of half width γ1. Adding `c·s1` moves it by at most β. If we only accept answers inside a
slightly smaller box (half width γ1 − β), then every point inside is equally likely, no
matter what the secret was. So an accepted `z` says nothing about `s1`. Answers outside
the small box are thrown away and the signer tries again. The second check does the same
job for `s2` through the rounding of `w`.

**Check yourself:** why does ML-DSA throw some signatures away? (An answer near the edge
of the box could reveal the secret. Inside the smaller box all answers look the same.)

### Lesson 4. Threshold signatures and why ML-DSA resists them [S5]

A (T, N) threshold scheme splits the key among N parties. Any T can sign, fewer than T
learn nothing. Shamir secret sharing does the splitting. For Schnorr-type signatures
(FROST) the parties just add up their partial signatures. ML-DSA breaks this in three ways:

1. **Shares of a short secret are not short.** Shamir shares are big random numbers, but
   ML-DSA needs short values.
2. **Rounding is not additive.** HighBits(a + b) is not HighBits(a) + HighBits(b), so
   parties cannot each round their own piece.
3. **Rejection needs the whole picture.** The checks look at the full `z` and full `w`,
   which no single party has.

And one trap: in old schemes, publishing `g^x` hides `x` (discrete log is hard). The
lattice look-alike `A·x` does **not** hide `x`, because it is a linear map. Linear maps
are undone by Gaussian elimination.

**Check yourself:** name the three reasons. (Shares not short, rounding not additive,
rejection needs everything.)

### Lesson 5. The four proposals [S6]

| Scheme | Who | Main idea | Trust model |
|---|---|---|---|
| Mithril | PQShield, Brave, Bristol | Short replicated shares, each party rejects on its own using a "hyperball" | Up to T−1 corrupt, at most 6 parties |
| Quorus | J.P. Morgan | MPC-friendly ML-DSA, adds a little noise e_w, releases w1 even on reject | Honest majority, up to 63 parties |
| Trilithium | Cybernetica | Phone + server + trusted helper (CRP) | One party may cheat |
| TALUS | Codebat | Pre-filter nonces offline (BCC), then sign in 2 rounds | Honest majority |

TALUS is the fastest (2 rounds) and the one with a public break history. That is why
it became our core target.

**Check yourself:** which scheme had a public attack before we started? (TALUS, by Niot.)

### Lesson 6. The two ways threshold ML-DSA breaks [S7]

**Way 1, publishing A·x.** TALUS v0.1 broadcast `A·s1,i` and `A·ŷ`. Because A is tall
and almost always invertible, anyone solves for `s1,i` and `ŷ` directly. Then one
signature gives the key: `s1 = c⁻¹·(z − y)`. No hard maths needed.

**Way 2, a noisy equation per signature.** TALUS v0.1 also dropped the `s2` check. Then
each signature gives `b = −c·s' + e`, where `s' = s2 − t0` is the secret part and `e` is
noise that is roughly uniform between −γ2 and +γ2. One equation is useless, the noise is
huge. But average many and the noise cancels. This is called **ILWE** (integer LWE).
Least squares needs about `N ≈ 4γ2² / (3τ)` signatures, which is 2^28 to 2^31.

We **reproduced both attacks** on our own TALUS v0.1 build: attack 1 got the key in 3/3
keys and 60/60 signatures, attack 2 matched Niot's formula to 0.97×.

**Check yourself:** why does `A·x` leak but `g^x` does not? (A·x is linear, so Gaussian
elimination undoes it. g^x needs a discrete log, which is hard.)

### Lesson 7. The problem we solved: the TALUS cap (P1) [S8]

TALUS v0.22 fixed way 1 with zero knowledge proofs. For way 2 it set a **cap**: change
the key after about 2^13 (ML-DSA-44) or 2^14 (ML-DSA-65, 87) signatures. The authors also
give a **uniqueness wall** around 2^15.2 to 2^16.4. Below the wall, they say, the
equations alone cannot even pin down the secret.

Why this was worth measuring:
- Niot's 2^28 is a crude estimate. He himself says it is "not optimised".
- TALUS keeps the noise inside a known interval with **sharp edges** (thanks to BCC).
  Sharp edges carry much more information than a smooth bell curve.
- Nobody outside the TALUS team had measured the real margin.

**Problem statement in one line:** find N*, the number of signatures at which a good
estimator recovers the secret 95% of the time, and compare it with the cap and the wall.
Below the cap = break. Above = margin in bits.

**Check yourself:** what are "cap" and "wall"? (Cap = signatures allowed per key. Wall =
the point where the signatures alone fix the secret uniquely.)

### Lesson 8. Our solution, the harness [S9]

Three layers, like a pipeline:

1. **ML-DSA core.** Our own implementation. It matches dilithium-py byte for byte and
   passes **81 official NIST ACVP test vectors**. It records every signing attempt with
   its secrets, so we can later check answers.
2. **Scheme view.** A filter that keeps only what a given scheme actually publishes.
   The secrets stop here. Views exist for plain ML-DSA, a leaky test variant, TALUS-BCC,
   TALUS v0.1, Mithril, plus simulators for Quorus, Trilithium and Kao.
3. **Estimators.** They see only the view's output, never the secret. Least squares,
   the "edge" estimator, ILP finishing, plus theory curves.

At the end, the experiment compares the estimate with the true key. Every run is seeded
and logged, so every number can be reproduced.

**Check yourself:** why must the estimator never see the secret? (Then any key it finds
could also be found by a real attacker from public data.)

### Lesson 9. The three estimators, with an analogy [S10]

Imagine guessing a friend's height from many cheap readings. Each reading is off by a
random amount between −10 cm and +10 cm, never more.

- **Least squares = averaging.** Average all readings. The error shrinks like 1/√N.
  Fine, but slow: 100 times more readings for 10 times better.
- **Edge estimator = use the limits.** If one reading says 180, the true height is
  between 170 and 190. Another says 172, so it is between 162 and 182. Combine: 170 to
  182. Every reading cuts the range. The range shrinks like 1/N, much faster. In maths
  this is a linear program (Chebyshev LP, solved with HiGHS, on GPU for speed).
- **ILP finishing.** The secret's numbers are integers. After the edge step, a few
  coefficients are still near a rounding boundary. An integer search inside the allowed
  region fixes them. This saves another ~1.1 bits.

**Check yourself:** why is the edge estimator faster than least squares? (It uses the
hard limits of the noise. Each sample cuts the possible region, so error falls like 1/N
instead of 1/√N.)

### Lesson 10. The main result [S11, S12]

On ML-DSA-44, one ring element, 20 trials per point:

| Method | Signatures needed | log2 |
|---|---|---|
| Least squares (Niot's method) | never succeeded, ~2^31.7 in our model | 31.7 |
| Edge, plain rounding | 100% at 2^17.2 | 17.2 |
| Edge + ILP, one element | 95% at 2^16.0 | 16.0 |
| Edge + ILP, whole secret | 95% at 2^16.09 (measured, 18/20) | 16.1 |
| TALUS cap | | 13 |
| Authors' wall | | 15.2 |

The margin table for all three sets (whole secret, 95%):

| Set | Cap | Wall | Ours | Above cap | Above wall |
|---|---|---|---|---|---|
| ML-DSA-44 | 2^13 | 2^15.2 | 2^16.09 (run) | 3.1 | 0.9 |
| ML-DSA-65 | 2^14 | 2^16.4 | 2^17.51 (extrapolated) | 3.5 | 1.1 |
| ML-DSA-87 | 2^14 | 2^16.2 | 2^17.51 (extrapolated) | 3.5 | 1.3 |

How to say it: "We need about 50,000 times fewer signatures than the published attack,
and we land only about one bit above the authors' own theoretical wall. So our
estimator is close to the best possible. And still it stays about 3 bits above the cap.
The cap holds, but it is thin."

"Whole secret" means all k ring elements must be right from the same signatures. If each
element succeeds with probability p, all k succeed with p^k. We measured this for ML-DSA-44
with 30 real keys in November and it matched the p^k prediction within a few points. That
is why the 65 and 87 numbers, which are extrapolated, can be trusted.

**Check yourself:** how many times more than the cap does ML-DSA-44 need? (2^3.1 ≈ 8.6.)

### Lesson 11. Why the result can be trusted: controls [S13]

A tool that "finds" keys everywhere is useless. So we tested it both ways:

- **Positive control.** Real ML-DSA-44 signing with the s2 check removed (so it leaks).
  The estimator recovered the secret in **9 of 9** runs.
- **Negative control.** Genuine, correct ML-DSA. The estimator returned the secret for
  **0 of 18** keys. It only returned −t0, which anyone can already work out from public
  data. So no false alarms.
- **End to end (gate B).** Real signatures through the TALUS view: 2/2 keys at 2×10^5,
  0/2 at 10^5. Agrees with N*.
- **Calibration.** Least squares error stayed within 2% of the theory curve at every N
  (10 trials per N, seed 2033).

Lesson learned: without the negative control we might have mistaken −t0 for a leak.

**Check yourself:** what does the negative control prove? (The tool does not invent keys.)

### Lesson 12. Other ways to attack the cap, all closed [S14]

- **Key rotation.** Is a new key really new, or a reshuffle of the old one? Spec says a
  fresh key generation, so leakage does not carry over.
- **Rejected attempts.** They happen offline. Rare online failures add at most ~0.03 bits.
- **Corrupt insider.** Can subtract its own share, but T honest shares remain. Needs
  2^24.8 to 2^29.7 signatures, 12 to 16 bits above the cap. (Only the TEE variant, which
  is not proposed, falls below the cap, and the authors say so.)
- **Corrupt coordinator.** Sees a useful value once every 2^33 to 2^37 sessions.
- **Lattice finishing below the wall.** At the cap we get about 43% of coefficients right.
  Feeding that into a lattice attack only lowers the cost from 2^123.8 to 2^120.6.
  Still impossible.

**Check yourself:** why can't a lattice attack finish the job at the cap? (The partial
answer is worth only about 3 bits, cost stays near 2^120.)

### Lesson 13. Side findings (stretch goals P2 to P4) [S15]

- **Mithril (P2), a proof gap.** Mithril claims safety for 2^50 signing queries. Its
  theorem uses a lemma about overlapping balls copied from Devevey et al. (ePrint
  2022/1249, App. A.6). That lemma uses the exponent n−1 where it should be (n−1)/2. With
  the correct value, the theorem only covers 2^26 to 2^37. We ran the authors' own Sage
  script and Go code. Real transcripts show no s2 leak (slope 0.004 ± 0.10). So this is a
  **proof error, not an attack.** Fixing it needs 1.3 to 8.5 times more repetitions K. We
  also wrote a corrected bound (within 0.04 bits of exact, held at all 320 test points).
  Hint loss: up to 23.9 bits for ML-DSA-65, against a reported 7 to 12.
- **Kao P2 (P4), a real key leak.** Every party broadcasts W_i and the masks cancel, so
  the sum is `A·y`, which is public. Gaussian elimination gives y, and then s1 from one
  signature. Shown at full ML-DSA size: **15 of 15 keys per set**, under 0.2 s each. Hold
  back one W_i and it drops to 0 of 15. Kao is not a NIST submission, but TALUS builds on it.
- **Quorus and Trilithium (P3).** No leak found at the statistical level. 272,664 Quorus
  signatures all verified. Two text errors in Quorus (a wrong bound, a wrong denominator)
  and a simulation gap in Trilithium (worth at most about log2(attempts) bits, once).

Disclosure: the Mithril and Kao findings have **not** been sent to the authors yet. In
the talk, call them "our reading of public documents, disclosure pending".

**Check yourself:** is the Mithril finding an attack? (No. It is a gap between the
parameters and the proof. Real transcripts showed no leak.)

### Lesson 14. Limits and the Phase 3 prototype [S16]

Limits, said honestly:
1. The TALUS channel is **our model**. The v0.22 writeup does not list exactly what each
   signature releases.
2. The whole secret was **run** only for ML-DSA-44. 65 and 87 are extrapolated (the -44
   run showed the extrapolation is accurate).
3. No lattice level test for Quorus and Trilithium rejected attempts.
4. The Mithril bound proof has not been reviewed outside our team.

Prototype: one command. Input a transcript file and a parameter set. Output the margin
table (N*, bits above cap and wall) with the controls, trial counts and seeds. Until the
TALUS reference code appears (from March 2027) it runs on our TALUS view.

**Check yourself:** what is the biggest limit? (The channel is our model, not the spec.)

---

## Level 3: likely questions and short answers

**Q. Did you break TALUS?** No. Our best attack needs about 3 bits (8 to 11 times) more
signatures than the cap allows.

**Q. Then what is the contribution?** The first independent measurement of the margin.
It is about 3 bits, not the ~15 that the published attack implies. A margin of 3 bits
leaves little room if someone finds a better estimator.

**Q. Why is the edge estimator so much better?** BCC gives the noise hard limits. Each
signature then cuts the possible secrets, error falls like 1/N instead of 1/√N.

**Q. How do you know your ML-DSA is correct?** It passes 81 official NIST ACVP vectors
and matches dilithium-py byte for byte.

**Q. How do you know your estimator does not make up keys?** Negative control: 0 of 18
genuine keys returned as secrets.

**Q. Why ML-DSA-44 mostly?** It leaks the most per signature (smallest γ2), so it is the
worst case for TALUS. We still ran single elements for 65 and 87.

**Q. Why n = 256 and not small toys?** Small rings make the attacker look weaker
(Fig. "ladder"). Only full size numbers are quoted.

**Q. What is the wall?** The authors' estimate of where the signatures alone fix the secret
uniquely. We land about 1 bit above it, so our estimator is near the best possible.

**Q. Is Mithril broken?** No. Its proof covers fewer signatures than claimed. Real
transcripts show no leak. It needs larger parameters or a fixed proof.

**Q. What would change your conclusion?** The real TALUS code releasing more than our
model assumes, or an estimator that gains another 3 bits.

**Q. Who did what?** See the contribution table on page 1 of the report. In short,
Ashmit led the TALUS cap experiments, Srivathsa led the harness core, Mithril, Kao,
Quorus and Trilithium.

---

## Numbers to memorise (the cheat card)

- Cap: 2^13 (44), 2^14 (65, 87). Wall: 2^15.2, 2^16.4, 2^16.2.
- Ours (whole secret, 95%): 2^16.09, 2^17.51, 2^17.51. Margin above cap 3.1 / 3.5 / 3.5 bits.
- Least squares: Niot formula 2^28 to 2^31; never succeeded in our runs.
- Gain over least squares: about 2^15.7, roughly 50,000 times.
- 81 ACVP vectors. Positive control 9/9. Negative control 0/18.
- Mithril: claimed 2^50, theorem gives 2^26 to 2^37. K up 1.3 to 8.5 times.
- Kao P2: key from 1 signature, 15/15 keys per set.
- 33 sources surveyed.
