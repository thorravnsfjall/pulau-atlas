/**
 * Honest land hover snippet — tags match legend Interior / Core / Front.
 * Injected by build.py into the floating-label land branch (never Canggu product chips).
 * Same pattern as pulau-sumba/build/land_hover.js.
 */
else if (mode === 'land') {
            // Real segments only — tags match legend Interior / Core / Front
            if (p.land && p.land.segments) {
              const segs = p.land.segments;
              if (segs.beachfront && segs.beachfront.usd_per_are) {
                const bf = segs.beachfront.usd_per_are;
                priceStr = '$' + bf[0].toLocaleString() + '–$' + bf[1].toLocaleString() + '/are ★ front';
              } else if (segs.near_coast && segs.near_coast.usd_per_are) {
                const nc = segs.near_coast.usd_per_are;
                const star = segs.inland ? ' ★' : '';
                priceStr = '$' + nc[0].toLocaleString() + '–$' + nc[1].toLocaleString() + '/are · core' + star;
              } else if (segs.inland && segs.inland.usd_per_are) {
                const inl = segs.inland.usd_per_are;
                priceStr = '$' + inl[0].toLocaleString() + '–$' + inl[1].toLocaleString() + '/are · interior';
              }
            }
            if (!priceStr && p.land && p.land.per_are_usd) priceStr = fmtRange(p.land.per_are_usd) + '/are';
          }
