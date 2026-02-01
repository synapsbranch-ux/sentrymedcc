1. Vue d'ensemble des Fonctionnalités (Ce que le module fait)
Ce module est exclusivement réservé au SUPER_ADMIN. Il ne concerne pas la gestion interne d'un hôpital, mais la gestion de la plateforme elle-même.

Création ("Onboarding") : En une seule action, déployer toute l'infrastructure logique pour un nouveau client (Hôpital + Campus Principal + Administrateur).

Cycle de vie : Suspendre (bloquer l'accès) ou réactiver un hôpital entier.

Commercial : Changer le plan d'abonnement (tier_pro, tier_free, etc.).

Supervision : Voir la liste globale de tous les tenants.

2. Ce que nous devons coder (La "Todo List" Technique)
Voici les fichiers manquants ou à modifier et les pièges à éviter pour chacun :

A. Data & Schemas (app/schemas/tenant.py)
Nous devons créer les DTOs (Data Transfer Objects) pour valider les entrées/sorties.

TenantCreate : Ne doit pas seulement demander le nom du tenant. Il doit obligatoirement inclure :

name & slug (pour le Tenant).

admin_email & admin_password (pour créer le premier utilisateur admin).

plan_id (pour l'abonnement initial).

TenantRead : Doit retourner l'ID, le slug, le statut, et les settings (pour voir le plan actuel).

TenantUpdate : Pour modifier le nom ou les settings.

B. Service Layer (app/services/tenant_service.py)
C'est ici que le risque de "paresse" de l'IA est le plus grand.

Fonction Critique : create_tenant_full(data)

Risque d'hallucination/erreur : L'IA crée souvent juste le Tenant et s'arrête là.

Exigence : Cette fonction doit ouvrir une Transaction Atomique qui effectue 4 insertions séquentielles :

Insert Tenant (Table tenants).

Insert Institution (Table institutions - ex: "Hôpital X Main Campus").

Insert SysUser (Table sys_users - Le premier admin).

Insert UserInstitution (Table de liaison - Lier cet admin à cette institution).

Rollback : Si l'étape 4 échoue, tout doit être annulé.

Fonctions de Gestion :

toggle_tenant_status(id, status) : Met à jour le champ status.

update_subscription(id, plan_id) : Met à jour subscription_id et le JSON settings.

C. API Layer (app/api/v1/endpoints/tenants.py)
Sécurité (Guard) : Contrairement au Module 2, ici nous n'utilisons pas l'isolation par Tenant (car le Super Admin doit tout voir).

Implementation : Depends(PermissionGuard(required_roles=['SUPER_ADMIN'])).

Note : Le PermissionGuard actuel (vu dans middleware.py) a déjà la logique pour laisser passer le Super Admin même sans header X-Tenant-Slug.

Endpoints à coder :

POST / : Appelle create_tenant_full.

GET / : Liste tout (pagination simple).

PUT /{id}/status : Bloquage d'urgence.

PUT /{id}/subscription : Gestion business.

D. AI Agent Tools (app/agent/tools/admin_tools.py)
Outil : admin_create_tenant

Signature : (name, slug, admin_email, plan).

Sécurité : L'outil doit vérifier explicitement : if agent.user.role.code != 'SUPER_ADMIN': raise Error.

Action : Il ne doit pas réinventer la roue SQL. Il doit appeler tenant_service.create_tenant_full.