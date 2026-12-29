import {
	createBlock,
	getPossibleBlockTransformations,
	parse,
	serialize,
	switchToBlockType,
	unstable__bootstrapServerSideBlockDefinitions as bootstrapBlockDefinitions,
} from '@wordpress/blocks';
import css from '../src/oik-css/block.json';
import geshi from '../src/oik-geshi/block.json';

// The editor controls and PHP previews aren't needed to transform blocks.
jest.mock( '@wordpress/block-editor', () => ( {} ) );
jest.mock( '@wordpress/components', () => ( {} ) );
jest.mock( '@wordpress/server-side-render', () => () => null, {
	virtual: true,
} );

beforeAll( () => {
	// WordPress supplies these definitions from register_block_type_from_metadata.
	bootstrapBlockDefinitions( {
		[ css.name ]: css,
		[ geshi.name ]: geshi,
	} );
	require( '../src' );
} );

const code = '.example {\n\tcolor: red;\n}';
const shared = {
	text: 'Example styles',
	className: 'example',
	style: { color: { text: '#123456' } },
};

it( 'offers GeSHi for CSS and selects CSS highlighting', () => {
	const block = createBlock( css.name, { ...shared, css: code } );
	expect( getPossibleBlockTransformations( [ block ] ) ).toContainEqual(
		expect.objectContaining( { name: geshi.name } )
	);
	const [ result ] = switchToBlockType( block, geshi.name );
	expect( result.attributes ).toEqual( {
		...shared,
		content: code,
		lang: 'css',
	} );
} );

it( 'offers CSS for GeSHi and restores the inline stylesheet', () => {
	const block = createBlock( geshi.name, {
		...shared,
		content: code,
		lang: 'css',
	} );
	expect( getPossibleBlockTransformations( [ block ] ) ).toContainEqual(
		expect.objectContaining( { name: css.name } )
	);
	const [ result ] = switchToBlockType( block, css.name );
	expect( result.attributes ).toEqual( { ...shared, css: code } );
} );

it( 'keeps the source file when saving as GeSHi and converting back', () => {
	const block = createBlock( css.name, {
		...shared,
		src: 'examples/example.css',
	} );
	const [ highlighted ] = switchToBlockType( block, geshi.name );
	const [ saved ] = parse( serialize( [ highlighted ] ) );
	expect( saved.attributes.src ).toBe( block.attributes.src );
	const [ restored ] = switchToBlockType( saved, css.name );
	expect( restored.attributes ).toEqual( block.attributes );
} );
