<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Sidebar configuration
    |--------------------------------------------------------------------------
    |
    | Use this configuration format for a static sidebar menu by adding or
    | removing items. This config is loaded from
    | Http\ViewComposers\SidebarViewComposer.php
    | In that file you can change how to get the sidebar menu configuration,
    | instead of using a static file, you can use a Model to obtain the
    | menu items dinamically from database applying own business logic.
    |
    */

	[
		'text' => 'Main Navigation',
		'heading' => 'true',
		'translate' => 'sidebar.heading.HEADER',
	],
	[
		'text' => 'Single View',
		'route' => 'singleview',
		'icon' => 'far fa-file',
		'translate' => 'sidebar.nav.SINGLEVIEW',
	],
	[
		'text' => 'Menu',
		'icon' => 'icon-speedometer',
		'route' => 'submenu',
		'translate' => 'sidebar.nav.menu.MENU',
		'label' => [
			'value' => 1,
			'color' => 'info',
		],
		'submenu' => [
			[
				'text' => 'Sub Menu',
				'translate' => 'sidebar.nav.menu.SUBMENU',
				'route' => 'submenu',
			],
		],
	],
];
