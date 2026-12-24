// Les mots des collections à thème, choisis à la main dans dictionnaire/mots.tsv.
// Un test vérifie que chacun existe dans le jeu.
const liste = (texte) => texte.trim().split(/\s+/);

export const THEMES = {
  bestiaire: liste(`
    abeille agneau aigle albatros alligator alouette âne ânesse anguille animal antilope araignée asticot
    autruche babouin babouine baleine bar baudet bécasse belette bélier bête biche bigorneau biquet biquette
    bison blaireau blatte boa boeuf bouc bouledogue bouquetin bourdon bourricot bourrique brebis brochet
    buffle bulot buse cabillaud cabri cachalot cafard caille caïman calmar caméléon canard canari cane caneton
    caniche caribou carpe castor cerf chacal chameau chamelle chamois chat chaton chenille cheval chèvre
    chevreau chevrette chevreuil chien chienne chimpanzé chinchilla chiot chouette cigale cigogne cloporte
    cobra coccinelle cochon colibri colin colombe condor coq coquelet corbeau cormoran corneille coucou
    couleuvre crabe crapaud crevette criquet crocodile crotale crustacé cygne daim dauphin daurade dinde
    dindon dogue dorade dromadaire écrevisse écureuil élan éléphant épagneul épervier escargot espadon étalon
    étourneau faisan faon faucon fauvette félin fennec flamant fouine fourmi frelon furet gazelle geai gibbon
    girafe goéland goret gorille grenouille grillon grive grue guenon guépard guêpe hamster hanneton hareng
    hase hérisson hermine héron hibou hippocampe hippopotame hirondelle homard huître hyène ibis iguane
    insecte jaguar jars jument kangourou koala laie lama lamantin lamproie langouste langoustine lapereau
    lapin lapine léopard levrette lévrier lézard libellule lièvre limace lion lionceau lionne loir lombric
    loup loutre louve louveteau lynx mammifère mammouth mante marabout marcassin marmotte marsouin martre
    méduse merlan merle mérou mésange mite moineau mollusque morse mouche mouette mouflon moule moustique
    mouton mule mulet mulot murène musaraigne ocelot oie oiseau oison orque otarie ouistiti ourse oursin
    ourson palourde panda panthère paon papillon pélican perdrix perroquet perruche phacochère phoque pic pie
    pieuvre pigeon pingouin pinson pintade piranha pivert poisson poney porc porcelet poulain poule poulet
    pouliche poulpe poussin puce puceron puma punaise putois python ragondin raie rapace rascasse rat renard
    renarde renne reptile requin rhinocéros roitelet rongeur rossignol rouget salamandre sanglier sangsue
    sardine saumon sauterelle scarabée scorpion serpent singe sole souris tamanoir tapir tatou taupe taureau
    termite têtard tigre tigresse tortue toucan tourterelle triton truie truite vache varan vautour veau ver
    vigogne vipère vison volaille wapiti yack zèbre zébu zibeline`),
  table: liste(`
    abricot agneau ail amande ananas anchois andouille andouillette armagnac artichaut asperge assiette
    aubergine avocat baguette banane basilic bavarois béchamel beignet beurre bière bifteck biscotte biscuit
    blanquette boeuf boisson bonbon bordeaux boudin bouillabaisse bouillon bourgogne brandade brie brioche
    brochette brocoli cacahuète cacao café calvados camembert canapé cannelle cantal caramel carotte cassoulet
    caviar céleri cerise champagne champignon chantilly charcuterie châtaigne chicorée chocolat chou
    choucroute ciboulette cidre citron citrouille clafoutis cognac compote concombre confit confiture consommé
    cornichon côtelette coulis courge courgette couscous crème crêpe croissant croquette croûton crudité curry
    datte dessert dinde eau échalote éclair endive entrecôte épice épinard escalope escargot estragon farce
    farine fenouil figue filet flageolet flan fondue fraise framboise frangipane frite fromage fruit galette
    gâteau gaufre gelée gigot gin gingembre glace goulasch gratin grenade grenadine groseille gruyère hachis
    hamburger hareng haricot huile jambon jambonneau jus ketchup kiwi lait laitue langoustine lard laurier
    légume lentille limonade macaron madeleine maïs mandarine mangue margarine marmelade mayonnaise menthe
    merguez meringue miche miel mirabelle moka moule moutarde munster muscade myrtille navet noisette noix
    nougat nouille oeuf oignon olive omelette orange orangeade paella pain palourde pamplemousse panais
    parmesan pastèque pastis pâté pâte pâtisserie pêche persil piment pistache pizza poire poireau pois poivre
    poivron pomme porto potage poulet poulette praline profiterole prune pruneau purée quenelle quiche radis
    ragoût raisin ratatouille ravioli réglisse rhubarbe rhum rillettes risotto riz roquefort rôti salade
    salami salsifis sandwich sardine sauce saucisse saucisson saumon sel semoule sirop sorbet soufflé soupe
    spaghetti steak sucette sucre tapioca tartare tarte tartine terrine thé thon thym tisane tomate tournedos
    truffe vanille velouté vermicelle viande vin vinaigre vinaigrette vodka whisky yaourt yoghourt`),
  musique: liste(`
    accord accordéon adagio air alto andante aria arpège balalaïka ballade ballet banjo barcarolle baryton
    basse basson batterie bémol berceuse biniou boléro bugle caisse cantate cantique carillon castagnette
    chanson chansonnette chant chanteur chanteuse chef choeur chorale chorégraphe clairon clarinette clavecin
    clavier concert concerto contralto contrebasse contrepoint cor cornemuse cornet couplet crescendo cymbale
    danse diapason dièse disque duo fanfare flamenco flûte flûtiste fugue gamme gong guitare guitariste
    harmonica harmonie harmonium harpe harpiste hautbois hymne instrument java jazz jazzman lied litanie luth
    luthier lyre mandoline mazurka mélodie mélomane menuet mesure métronome musicien musicienne musicologue
    musique nocturne note octave ode opéra opérette oratorio orchestration orchestre organiste orgue ouverture
    partition percussion phonographe pianiste piano piccolo pipeau polka polonaise polyphonie prélude psaume
    quatuor quintette récital refrain rengaine requiem ritournelle rock romance ronde rondeau rondo rythme
    samba saxo saxophone saxophoniste sérénade sextuor sifflet solfège soliste solo sonate sonatine sonnerie
    soprano swing symphonie tambour tambourin tambourinaire tango tempo ténor timbale timbre trio trombone
    trompette trompettiste tuba tympanon valse vibraphone vielle viole violon violoncelle violoncelliste
    violoniste virtuose vocalise xylophone`),
  jardin: liste(`
    abricotier acacia acanthe aloès amandier amaryllis anémone arbre arbrisseau arbuste arrosoir aubépine
    azalée bambou bananier baobab basilic bêche bégonia bleuet bosquet bouleau bouquet bourgeon bouton bouture
    branche brin brindille broussaille bruyère buis buisson cactus camélia campanule capucine cèdre cerfeuil
    cerisier champ chardon charme charmille châtaignier chêne chèvrefeuille chiendent chrysanthème ciguë
    citronnier clématite colchique coquelicot corolle crocus cyclamen cyprès dahlia digitale ébène écorce
    églantier églantine épi épine érable eucalyptus feuillage feuille feuillu ficus figuier fleur fleuriste
    forsythia fougère fraisier framboisier frêne fuchsia fusain gazon genêt genévrier genièvre gentiane
    géranium germe giroflée glaïeul glycine graine gui herbe herbier hêtre hibiscus hortensia houx immortelle
    iris jachère jacinthe jardin jardinier jardinière jasmin jonc jonquille laurier lavande lichen lierre
    lilas lis liseron lotus lys magnolia mandragore marguerite marronnier mauve mélèze mimosa mousse mousseron
    muguet mûrier myosotis narcisse nénuphar noisetier noyer oeillet olivier oranger orchidée orme ortie osier
    palmier pâquerette parterre pavot pelouse pensée pépinière pétale pétunia peuplier pin pissenlit pistil
    pivoine plantation plante platane poirier pollen pommier potager pousse primevère prunier racine rameau
    râteau réséda rhododendron ronce rosace rose roseau roseraie rosier sapin saule saxifrage sécateur séquoia
    serre sève souche sycomore terreau thuya tige tilleul tondeuse tonnelle tournesol trèfle treille troène
    tronc tulipe verger verveine vigne violette volubilis yucca zinnia`),
};
