/**
 * Especificação de testes de regras Firestore para o aplicativo Menuê.
 * Verifica os 12 cenários adversariais descritos em security_spec.md:
 * 1. Bloqueio de listagem em /accounts
 * 2. Bloqueio de escalação de role em /accounts/{id}
 * 3. Bloqueio de alteração de pinHash/pinSalt em /accounts/{id}
 * 4. Rejeição de campo fantasma em /menu_items/{id}
 * 5. Rejeição de criação de item por conta role == 'cliente'
 * 6. Rejeição de documentId inválido (ID poisoning)
 * 7. Rejeição de createdAt forjado pelo cliente
 * 8. Rejeição de pedido com accountId inexistente
 * 9. Rejeição de lista items acima de 25 elementos
 * 10. Rejeição de alteração de total/subtotal em update de pedido
 * 11. Bloqueio de alteração de pedido entregue por não-admin
 * 12. Rejeição de escrita em /settings/restaurant por conta não-admin
 */

export const DIRTY_DOZEN_PAYLOADS = [
  { id: 1, collection: 'accounts', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 2, collection: 'accounts', operation: 'update', payload: { role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { id: 3, collection: 'accounts', operation: 'update', payload: { pinHash: '0'.repeat(64) }, expected: 'PERMISSION_DENIED' },
  { id: 4, collection: 'menu_items', operation: 'create', payload: { isVerified: true }, expected: 'PERMISSION_DENIED' },
  { id: 5, collection: 'menu_items', operation: 'create', payload: { updatedByAccountId: 'cliente_teste' }, expected: 'PERMISSION_DENIED' },
  { id: 6, collection: 'orders', operation: 'create', docId: 'x'.repeat(200), expected: 'PERMISSION_DENIED' },
  { id: 7, collection: 'orders', operation: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 8, collection: 'orders', operation: 'create', payload: { accountId: 'conta_inexistente' }, expected: 'PERMISSION_DENIED' },
  { id: 9, collection: 'orders', operation: 'create', payload: { items: Array(30).fill({ name: 'x' }) }, expected: 'PERMISSION_DENIED' },
  { id: 10, collection: 'orders', operation: 'update', payload: { status: 'preparo', total: 1 }, expected: 'PERMISSION_DENIED' },
  { id: 11, collection: 'orders', operation: 'update', payload: { status: 'recebido', updatedByAccountId: 'cliente_teste' }, expected: 'PERMISSION_DENIED' },
  { id: 12, collection: 'settings', operation: 'update', payload: { brandName: 'Hack', updatedByAccountId: 'cliente_teste' }, expected: 'PERMISSION_DENIED' },
] as const;
