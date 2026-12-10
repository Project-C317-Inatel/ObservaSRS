import { Router } from 'express';

import { exigirAdministrador, exigirAutenticacao } from '../auth/auth.middleware.js';
import { cadastrar, consultar, editar, excluir, listar } from './fonte-dado.controller.js';

export const fonteDadoRoutes = Router();

fonteDadoRoutes.use('/admin/fontes-dados', exigirAutenticacao, exigirAdministrador);
fonteDadoRoutes.post('/admin/fontes-dados', cadastrar);
fonteDadoRoutes.patch('/admin/fontes-dados/:id', editar);
fonteDadoRoutes.delete('/admin/fontes-dados/:id', excluir);
fonteDadoRoutes.get('/admin/fontes-dados', listar);
fonteDadoRoutes.get('/admin/fontes-dados/:id', consultar);
