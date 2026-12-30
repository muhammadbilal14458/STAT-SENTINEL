# Research findings

All policies were frozen on 31,494 validation records and measured using 22,544 held-out KDDTest+ records. Test ROC-AUC was 0.9152 for Z-score, 0.8202 for IQR and 0.7802 for supplemental modified Z-score. All three selected log1p using validation AUC.

| Method | Policy | Cutoff | Validation FAR | Validation recall | Test FAR | Test recall | Test F1 |
|---|---|---:|---:|---:|---:|---:|---:|
| zscore | conventional | 3 | 27.79% | 97.48% | 17.65% | 88.83% | 0.8787 |
| zscore | youden | 5.6813 | 8.08% | 84.19% | 4.41% | 64.93% | 0.7717 |
| zscore | far1 | 13.486 | 0.93% | 59.82% | 0.43% | 19.22% | 0.3216 |
| iqr | conventional | 1.5 | 46.59% | 99.88% | 36.99% | 95.75% | 0.8559 |
| iqr | youden | 5.4923 | 23.28% | 96.70% | 17.93% | 81.27% | 0.8342 |
| iqr | far1 | 35 | 0.96% | 6.43% | 1.15% | 8.54% | 0.1561 |
| mad | conventional | 3.5 | 34.15% | 99.15% | 28.09% | 88.66% | 0.8447 |
| mad | youden | 9.5211 | 22.55% | 97.69% | 18.39% | 77.67% | 0.8108 |
| mad | far1 | 66.774 | 0.00% | 0.00% | 0.00% | 0.00% | 0.0000 |

For a validation FAR target of at most 1%, Z-score at 13.486 detected 59.82% of validation attacks at 0.93% FAR. On test it detected 2,467 attacks and flagged 42 normal connections. The 19.22% test recall limits its suitability as a standalone detector. At the Youden cutoff, Z-score achieved 64.93% test recall at 4.41% FAR.

## Errors

- Z-score Youden missed 721 of 1,231 guess_passwd, 657 of 665 smurf and 526 of 737 apache2 records. Among its 428 false alarms, same_srv_rate was the top contribution for 78, dst_host_diff_srv_rate for 69 and diff_srv_rate for 68.
- IQR Youden missed 1,187 of 1,231 guess_passwd records. Destination-host same-source-port rate was the top contribution on 731 of its 1,741 false alarms.
- Modified Z-score selected the no-alert validation cutoff under the FAR cap, with zero test detections. It retained seven features, against 12 for IQR and 36 for Z-score.
- These are descriptive feature contributions. Legacy traffic, max aggregation, excluded sparse features and correlated records limit inference.
