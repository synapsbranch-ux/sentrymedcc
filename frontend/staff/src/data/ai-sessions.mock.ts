export const MOCK_AI_SESSIONS = [
    {
        id: "session-1",
        created_at: "2026-01-30T09:00:00Z",
        messages: [
            {
                role: "user",
                content: "Trouver le patient Jean Pierre"
            },
            {
                role: "assistant",
                content: `J'ai trouvé **1 patient** correspondant à 'Jean Pierre':

### Jean Pierre Baptiste
- **MRN**: P-2026-0042
- **Date de naissance**: 15 Mars 1985 (40 ans)
- **Dernière visite**: 28 Janvier 2026

Souhaitez-vous consulter son dossier?`
            },
            {
                role: "user",
                content: "Oui, montre-moi ses allergies"
            },
            {
                role: "assistant",
                content: `Jean Pierre Baptiste a **2 allergies documentées**:

| Allergène | Sévérité | Réaction |
|----------|----------|----------|
| 🔴 Pénicilline | **Sévère** | Anaphylaxie |
| 🟡 Ibuprofène | Légère | Éruption cutanée |

> ⚠️ Je signalerai ces allergies si vous prescrivez des médicaments apparentés.`
            }
        ]
    },
    {
        id: "session-2",
        created_at: "2026-01-30T10:15:00Z",
        messages: [
            {
                role: "user",
                content: "Quels résultats de laboratoire sont en attente aujourd'hui?"
            },
            {
                role: "assistant",
                content: `## Résultats de Laboratoire en Attente (Aujourd'hui)

Vous avez **3 résultats de laboratoire en attente**:

1. **Marie Joseph** - NFS - Prélevé à 08:30
2. **Paul Antoine** - Bilan Métabolique - Prélevé à 09:15  
3. **Sophie Martin** - Fonction Thyroïdienne - Prélevé à 10:00

Voulez-vous être notifié lorsque les résultats seront prêts?`
            }
        ]
    },
    {
        id: "session-3",
        created_at: "2026-01-30T11:30:00Z",
        messages: [
            {
                role: "user",
                content: "Vérifier les interactions médicamenteuses pour Metformine et Lisinopril"
            },
            {
                role: "assistant",
                content: `## Analyse des Interactions Médicamenteuses

### Metformine + Lisinopril

| Niveau | Résultat |
|--------|----------|
| **Risque** | ✅ Faible |
| **Type** | Interaction mineure |

**Détails:**
Ces médicaments sont généralement sûrs à utiliser ensemble. Cependant:

- 📊 **Surveillance glycémique** recommandée car le Lisinopril peut potentialiser l'effet hypoglycémiant
- 🩺 **Fonction rénale** à surveiller, surtout chez les patients diabétiques

> 💡 Cette combinaison est couramment prescrite pour les patients atteints de diabète de type 2 avec hypertension.`
            }
        ]
    }
];
