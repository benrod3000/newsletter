<?php
/**
 * Plugin Name: Veloce Forms
 * Description: Add a hosted Veloce signup form or download offer with a block or shortcode.
 * Version: 0.2.1
 * Requires at least: 6.3
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 * Text Domain: veloce-forms
 */
defined( 'ABSPATH' ) || exit;

function veloce_forms_render( $attributes ) {
    $url = trim( (string) ( $attributes['url'] ?? '' ) );
    if ( ! preg_match( '~^https://newsletter\.brod3000\.com/w/[a-zA-Z0-9_-]+(?:\?source=[a-zA-Z0-9_-]+)?$~D', $url ) ) {
        return '';
    }
    $safe = esc_url( $url );
    $link = '<a href="' . $safe . '">' . esc_html__( 'Open signup form', 'veloce-forms' ) . '</a>';
    if ( ! empty( $attributes['linkOnly'] ) ) {
        return '<div class="wp-block-veloce-form">' . $link . '</div>';
    }
    wp_enqueue_script( 'veloce-forms-view' );
    return '<div class="wp-block-veloce-form"><iframe data-veloce-form title="' . esc_attr__( 'Veloce signup form', 'veloce-forms' ) . '" src="' . $safe . '" width="100%" height="420" style="display:block;border:0;max-width:100%" loading="lazy" referrerpolicy="no-referrer"></iframe>' . $link . '</div>';
}

add_action( 'init', function () {
    wp_register_script( 'veloce-forms-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n' ), '0.2.1', true );
    wp_register_script( 'veloce-forms-view', plugins_url( 'view.js', __FILE__ ), array(), '0.2.1', true );
    register_block_type( 'veloce/form', array(
        'api_version' => 3,
        'editor_script' => 'veloce-forms-editor',
        'attributes' => array(
            'url' => array( 'type' => 'string', 'default' => '' ),
            'linkOnly' => array( 'type' => 'boolean', 'default' => false ),
        ),
        'render_callback' => 'veloce_forms_render',
    ) );
    add_shortcode( 'veloce_form', function ( $atts ) {
        return veloce_forms_render( array( 'url' => $atts['url'] ?? '' ) );
    } );
} );

// Keep setup optional. No redirects or external requests on activation.
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), function ( $links ) {
    if ( current_user_can( 'manage_options' ) ) {
        array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=veloce-forms' ) ) . '">' . esc_html__( 'Set up', 'veloce-forms' ) . '</a>' );
    }
    return $links;
} );

add_action( 'admin_menu', function () {
    add_options_page( 'Veloce Forms', 'Veloce Forms', 'manage_options', 'veloce-forms', 'veloce_forms_setup' );
} );

function veloce_forms_setup() {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    ?>
    <div class="wrap">
        <h1>Veloce Forms</h1>
        <p>Use a public form link. You won’t need a WordPress API key or a Veloce password here.</p>
        <div class="card">
            <h2>1. Get your form link</h2>
            <p>Publish a form in Veloce, then choose Copy Link. Already have a form? Use its existing link.</p>
            <p><a class="button button-primary" target="_blank" rel="noopener noreferrer" href="https://newsletter.brod3000.com/dashboard/widgets?setup=wordpress">Open Capture Forms ↗</a>
            <a class="button" target="_blank" rel="noopener noreferrer" href="https://newsletter.brod3000.com/signup?setup=wordpress">Create a Veloce account ↗</a></p>
        </div>
        <div class="card">
            <h2>2. Add the block</h2>
            <p>Edit a page, insert <strong>Veloce Form</strong> and paste the link. Choose link only to wait until someone clicks before connecting to Veloce.</p>
            <p>Using the classic editor? Replace FORM_ID with your form’s ID.</p>
            <code style="overflow-wrap:anywhere">[veloce_form url="https://newsletter.brod3000.com/w/FORM_ID"]</code>
            <p><a class="button" href="<?php echo esc_url( admin_url( 'edit.php?post_type=page' ) ); ?>">Choose a page</a></p>
        </div>
        <div class="card">
            <h2>3. Preview before publishing</h2>
            <p>Check the form and its fallback link on desktop and mobile. Verify the consent wording and any download offer. Preview submissions are real.</p>
            <p>Embedded forms send request data including the visitor’s IP address to Veloce when loaded. Form responses go directly to Veloce. Review your privacy notice before publishing.</p>
        </div>
    </div>
    <?php
}
