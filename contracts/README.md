# contracts

Bütün modüllerin ortak dili. Dosyaları yalnız **Özgür-Claude** değiştirir; değişiklik için üç kişinin onayı gerekir.

- `catalog.py`: 9 kavram, 17 yanılgı etiketi, avatar listesi, öğrenci metinlerinde yasak sözler (`forbidden_in`). Tek kaynak.
- `schemas.py`: Pydantic modelleri. `StepPublic` öğrenciye giden tek adım biçimidir; `role`, `concept` ve etiket içermez. Kavram puanı da öğrenciye gitmez; yerine `leaf_level` gider.
- `examples/*.json`: sahte veri. Arayüz ve testler, gerçek modül hazır olana kadar bunlarla çalışır.

Backend ve runner imajları repo kökünden derlenir, yoksa bu klasör bulunamaz.

v1.1'de değişen alanların listesi: `docs/TreeWay-Teknik-Dokuman.md`, bölüm 20.
