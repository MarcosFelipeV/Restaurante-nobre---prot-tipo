# Especificação de Segurança Firestore — Menuê

## Invariantes de Dados
1. Nenhuma coleção permite escrita sem validação estrita de schema (`isValid[Entity]`), limites de tamanho (`.size()`) e chaves permitidas (`hasAll` + `hasOnly`).
2. A coleção `accounts` bloqueia `allow list` (impede varredura/enumeração de contas) e impede qualquer alteração de `role`, `pinHash`, `pinSalt` ou `createdAt` após o cadastro.
3. Configurações (`settings/restaurant`), categorias (`menu_categories`) e produtos (`menu_items`) só aceitam escrita quando `updatedByAccountId` referencia uma conta existente em `accounts` com `role == 'admin'`.
4. Pedidos (`orders`) e chamados de garçom (`waiter_calls`) exigem `accountId` existente em `accounts`, valores monetários dentro de limites seguros, array de itens limitado (`1..25`) e carimbo de tempo do servidor (`request.time`).
5. Atualizações de status em `orders` usam bloqueio de estado terminal (`entregue` / `cancelado` só alteráveis por administrador) e `affectedKeys().hasOnly(...)`.

## Dirty Dozen — Payloads Adversariais (devem retornar PERMISSION_DENIED)
1. **Enumeração de contas**: `list` em `/accounts`.
2. **Escalação de privilégio**: `update` em `/accounts/{id}` tentando alterar `role` de `cliente` para `admin`.
3. **Sequestro de hash**: `update` em `/accounts/{id}` tentando trocar `pinHash` ou `pinSalt`.
4. **Campo fantasma (Shadow Field)**: `create` em `/menu_items/{id}` com campo extra `isVerified: true`.
5. **Escrita de cardápio por cliente comum**: `create` em `/menu_items/{id}` com `updatedByAccountId` de uma conta `cliente`.
6. **ID envenenado**: `create` em `/orders/{id}` com ID de 300 caracteres ou caracteres inválidos (`../admin`).
7. **Timestamp forjado**: `create` em `/orders/{id}` com `createdAt` definido manualmente pelo cliente (diferente de `request.time`).
8. **Pedido órfão**: `create` em `/orders/{id}` com `accountId` inexistente em `/accounts`.
9. **Exaustão de array (Denial of Wallet)**: `create` em `/orders/{id}` com 100 itens no array `items`.
10. **Alteração de valor em update de status**: `update` em `/orders/{id}` tentando alterar `total` junto com `status`.
11. **Bypass de estado terminal**: `update` em `/orders/{id}` já `entregue` por conta não-admin.
12. **Mutação de settings por não-admin**: `update` em `/settings/restaurant` por conta com `role: 'cliente'`.
