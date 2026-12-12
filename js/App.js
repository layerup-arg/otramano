import { CONFIG } from './config.js';
import { ApiClient } from './core/ApiClient.js';
import { AuthClient } from './core/AuthClient.js';
import { Router } from './core/Router.js';

import { ConfigRepository } from './repositories/ConfigRepository.js';
import { VersionRepository } from './repositories/VersionRepository.js';
import { ProfileRepository } from './repositories/ProfileRepository.js';
import { SchoolRepository } from './repositories/SchoolRepository.js';
import { CatalogRepository } from './repositories/CatalogRepository.js';
import { OfferRepository } from './repositories/OfferRepository.js';
import { WantRepository } from './repositories/WantRepository.js';
import { MemberRepository } from './repositories/MemberRepository.js';
import { UniformRepository } from './repositories/UniformRepository.js';
import { UniformOfferRepository } from './repositories/UniformOfferRepository.js';
import { UniformWantRepository } from './repositories/UniformWantRepository.js';

import { AppStatusModel } from './models/AppStatusModel.js';
import { SessionModel } from './models/SessionModel.js';
import { WelcomeController } from './controllers/WelcomeController.js';
import { SchoolMenuController } from './controllers/SchoolMenuController.js';
import { modal } from './views/Modal.js';
import { CatalogAdminModel } from './models/CatalogAdminModel.js';
import { SellModel } from './models/SellModel.js';
import { SearchModel } from './models/SearchModel.js';
import { MatchesModel } from './models/MatchesModel.js';
import { UniformMatchesModel } from './models/UniformMatchesModel.js';
import { HomeMatchesModel } from './models/HomeMatchesModel.js';
import { CATEGORIES } from './categories.js';
import { ConversationsModel } from './models/ConversationsModel.js';
import { ConversationRepository } from './repositories/ConversationRepository.js';
import { ConversationController } from './controllers/ConversationController.js';
import { ConversationsListController } from './controllers/ConversationsListController.js';
import { MembersAdminModel } from './models/MembersAdminModel.js';
import { UniformsAdminModel } from './models/UniformsAdminModel.js';
import { UniformsSellModel } from './models/UniformsSellModel.js';
import { UniformsBuyModel } from './models/UniformsBuyModel.js';

import { LayoutView } from './views/LayoutView.js';

import { HomeController } from './controllers/HomeController.js';
import { JoinController } from './controllers/JoinController.js';
import { AdminController } from './controllers/AdminController.js';
import { AdminMembersController } from './controllers/AdminMembersController.js';
import { AdminUniformsController } from './controllers/AdminUniformsController.js';
import { UniformsBuyController } from './controllers/UniformsBuyController.js';
import { UniformsSellController } from './controllers/UniformsSellController.js';
import { SellController } from './controllers/SellController.js';
import { SearchController } from './controllers/SearchController.js';
import { MatchesController } from './controllers/MatchesController.js';
import { UniformMatchesView } from './views/UniformMatchesView.js';
import { NotFoundController } from './controllers/NotFoundController.js';

/**
 * Punto de armado de la app (composition root).
 * Acá se crean UNA vez el login, el cliente, los repositorios y los modelos,
 * y se registran las rutas. Para agregar una pantalla nueva:
 *   1. crear su View en js/views/
 *   2. crear su Controller en js/controllers/
 *   3. registrar la ruta en #registerRoutes()
 */
export class App {
  constructor(root) {
    this.root = root;

    // Infraestructura
    this.auth = new AuthClient(CONFIG.supabase);
    this.api = new ApiClient({ ...CONFIG.supabase, getToken: () => this.auth.getAccessToken() });

    // Repositorios (acceso a datos)
    this.repos = {
      config: new ConfigRepository(this.api),
      version: new VersionRepository(CONFIG.github),
      profiles: new ProfileRepository(this.api),
      schools: new SchoolRepository(this.api),
      catalog: new CatalogRepository(this.api),
      offers: new OfferRepository(this.api),
      wants: new WantRepository(this.api),
      members: new MemberRepository(this.api),
      conversations: new ConversationRepository(this.api),
      uniforms: new UniformRepository(this.api),
      uniformOffers: new UniformOfferRepository(this.api),
      uniformWants: new UniformWantRepository(this.api),
    };

    // Modelos compartidos
    this.models = {
      status: new AppStatusModel({
        configRepo: this.repos.config,
        versionRepo: this.repos.version,
        isConfigured: this.api.isConfigured,
      }),
      session: new SessionModel({
        auth: this.auth,
        profileRepo: this.repos.profiles,
        schoolRepo: this.repos.schools,
      }),
      catalogAdmin: new CatalogAdminModel(this.repos.catalog),
      membersAdmin: new MembersAdminModel(this.repos.members),
      uniformsAdmin: new UniformsAdminModel(this.repos.uniforms),
      uniformsSell: new UniformsSellModel({ uniformRepo: this.repos.uniforms, offerRepo: this.repos.uniformOffers }),
      uniformsBuy: new UniformsBuyModel({
        uniformRepo: this.repos.uniforms,
        wantRepo: this.repos.uniformWants,
        offerRepo: this.repos.uniformOffers,
        schoolRepo: this.repos.schools,
      }),
      sell: new SellModel({
        catalogRepo: this.repos.catalog,
        offerRepo: this.repos.offers,
        wantRepo: this.repos.wants,
      }),
      search: new SearchModel({
        catalogRepo: this.repos.catalog,
        wantRepo: this.repos.wants,
        offerRepo: this.repos.offers,
      }),
    };
    // Coincidencias en los dos sentidos (inicio + pantalla completa)
    const matchDeps = {
      catalogRepo: this.repos.catalog,
      wantRepo: this.repos.wants,
      offerRepo: this.repos.offers,
      schoolRepo: this.repos.schools,
    };
    this.models.conversations = new ConversationsModel({
      conversationRepo: this.repos.conversations,
      catalogRepo: this.repos.catalog,
    });
    this.models.matches = {
      [MatchesModel.MODE.HAVE]: new MatchesModel({ mode: MatchesModel.MODE.HAVE, ...matchDeps }),
      [MatchesModel.MODE.NEED]: new MatchesModel({ mode: MatchesModel.MODE.NEED, ...matchDeps }),
    };
    // Coincidencias de uniformes (misma prenda y talle)
    const uniformMatchDeps = {
      uniformRepo: this.repos.uniforms,
      offerRepo: this.repos.uniformOffers,
      wantRepo: this.repos.uniformWants,
      schoolRepo: this.repos.schools,
    };
    this.models.uniformMatches = {
      [UniformMatchesModel.MODE.HAVE]: new UniformMatchesModel({ mode: UniformMatchesModel.MODE.HAVE, ...uniformMatchDeps }),
      [UniformMatchesModel.MODE.NEED]: new UniformMatchesModel({ mode: UniformMatchesModel.MODE.NEED, ...uniformMatchDeps }),
    };
    // Inicio: las coincidencias de todas las categorías, con pestañas (la clave es el id de js/categories.js)
    this.models.homeMatches = new HomeMatchesModel({
      categories: CATEGORIES,
      models: { libros: this.models.matches, uniformes: this.models.uniformMatches },
    });
  }

  async start() {
    // 1. Layout fijo
    this.layout = new LayoutView(this.root);
    // Cartel de PRUEBA en desarrollo (no en localhost, para no ensuciar los videos de herramientas/video)
    const testBanner = CONFIG.entorno === 'desarrollo' && location.hostname !== 'localhost';
    this.layout.render({ appName: CONFIG.appName, testBanner });
    this.layout.onAction('logout', () => this.#confirmLogout());
    this.schoolMenu = new SchoolMenuController({ session: this.models.session });
    this.layout.onAction('school-menu', () => this.schoolMenu.open());
    this.models.session.on('change', s => this.#syncLayout(s));
    this.models.status.on('change', () => this.#syncLayout(this.models.session.state));

    // 2. Login: leer tokens de la URL ANTES de que el router mire el #hash
    await this.auth.init();

    // 3. Pantallas
    this.router = new Router(this.layout.outlet, { notFound: () => new NotFoundController() });
    this.#registerRoutes();
    this.router.start();

    // 4. Datos iniciales
    this.models.status.load();
    this.models.session.load();
  }

  #registerRoutes() {
    const { session, status, catalogAdmin, membersAdmin, uniformsAdmin, uniformsSell, uniformsBuy, sell, search, matches, uniformMatches, homeMatches, conversations } = this.models;
    const { HAVE } = MatchesModel.MODE;
    // Coincidencias: 'tienen' o 'necesitan'; cualquier otra cosa (links viejos) → 'tienen'
    const matchesOf = mode => new MatchesController({ session, matches: matches[mode] ?? matches[HAVE] });
    const uniformMatchesOf = mode => new MatchesController({
      session, matches: uniformMatches[mode] ?? uniformMatches[HAVE], ViewClass: UniformMatchesView,
    });

    const home = section => new HomeController({ section, session, status, homeMatches, conversations });
    this.router.add('/', () => home(null));
    this.router.add('/publica', () => home('publica'));
    this.router.add('/busca', () => home('busca'));
    this.router.add('/coordina', () => home('coordina'));
    this.router.add('/conversacion/:id', ({ id }) => new ConversationController({
      id, session, conversations, matchModels: { libros: matches, uniformes: uniformMatches },
    }));
    this.router.add('/conversaciones/finalizadas', () => new ConversationsListController({ session, conversations }));
    this.router.add('/unirme', () => new JoinController({ session }));
    this.router.add('/bienvenida', () => new WelcomeController({ session }));
    this.router.add('/admin', () => new AdminController({ session, catalog: catalogAdmin }));
    this.router.add('/admin/uniformes', () => new AdminUniformsController({ session, uniforms: uniformsAdmin }));
    this.router.add('/admin/miembros', () => new AdminMembersController({ session, members: membersAdmin }));
    this.router.add('/vendo', () => new SellController({ session, sell }));
    this.router.add('/compro', () => new SearchController({ session, search }));
    this.router.add('/uniformes/vendo', () => new UniformsSellController({ session, sell: uniformsSell }));
    this.router.add('/uniformes/compro', () => new UniformsBuyController({ session, buy: uniformsBuy }));
    this.router.add('/uniformes/coincidencias/:mode', ({ mode }) => uniformMatchesOf(mode));
    this.router.add('/busco', () => new SearchController({ session, search })); // link viejo
    this.router.add('/coincidencias', () => matchesOf(HAVE));
    this.router.add('/coincidencias/:mode', ({ mode }) => matchesOf(mode));
  }

  #syncLayout(session) {
    const loggedIn = session.status !== SessionModel.STATUS.ANONYMOUS && session.status !== SessionModel.STATUS.LOADING;
    this.layout.setUser(loggedIn ? { fullName: session.fullName } : null);
    this.layout.setAdmin(session.status === SessionModel.STATUS.READY && session.isAdmin);
    this.layout.setSchool({
      name: session.school?.name ?? null,   // solo cuando ya entró a una escuela
      campus: session.campus?.name,
      clickable: session.status === SessionModel.STATUS.READY,
    });
  }

  async #confirmLogout() {
    const ok = await modal.confirm({ title: '¿Cerrar sesión?', confirmLabel: 'Cerrar sesión' });
    if (!ok) return;
    await this.models.session.logout();
    location.hash = '#/';
  }
}
