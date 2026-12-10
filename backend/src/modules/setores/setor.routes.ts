import { Router } from 'express';

import { exigirAdministrador, exigirAutenticacao } from '../auth/auth.middleware.js';
import { cadastrar, consultar, editar, excluir, listar } from './setor.controller.js';

export const setorRoutes = Router();

setorRoutes.use('/admin/setores', exigirAutenticacao, exigirAdministrador);
setorRoutes.post('/admin/setores', cadastrar);
setorRoutes.patch('/admin/setores/:id', editar);
setorRoutes.delete('/admin/setores/:id', excluir);
setorRoutes.get('/admin/setores', listar);
setorRoutes.get('/admin/setores/:id', consultar);
