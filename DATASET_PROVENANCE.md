# Dataset provenance

The University of New Brunswick describes NSL-KDD and its two full text partitions. The original download is no longer hosted there. Cite Tavallaee, Bagheri, Lu and Ghorbani (2009), [A Detailed Analysis of the KDD CUP 99 Data Set](https://doi.org/10.1109/CISDA.2009.5356528), and the [Canadian Institute for Cybersecurity dataset page](https://www.unb.ca/cic/datasets/nsl.html).

| File | Records | Normal | Attack | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| KDDTrain+.txt | 125,973 | 67,343 | 58,630 | 1b86d2f957b33082081bba410fe129b475efebcc13c9014c3f447c8271aadf95 |
| KDDTest+.txt | 22,544 | 9,711 | 12,833 | fa46b0935342616aa83b7c2578db355b6a7aaabbc492248172c7a1e8b7ab8f84 |

Both full text partitions matched byte for byte between [jmnwong/NSL-KDD-Dataset](https://github.com/jmnwong/NSL-KDD-Dataset) and [defcom17/NSL_KDD](https://github.com/defcom17/NSL_KDD). The loader requires 43 comma-separated columns, finite and nonnegative numeric inputs, expected shape and normal counts, attack-type labels, and valid difficulty scores.

The previously configured Zenodo record passed its published checksums but supplied tab-separated files. Its test artifact used binary labels and excluded difficulty. Those bytes are retained locally under data/rejected-zenodo/ and were excluded from the benchmark. Neither those copies nor the full dataset files belong in the submission repository.

The split applied only to KDDTrain+ and was stratified by binary label using seed 233661. Fit had 94,479 rows, including 50,507 normal rows used for fitting. Validation had 31,494 rows. The original KDDTest+ partition was kept intact.
