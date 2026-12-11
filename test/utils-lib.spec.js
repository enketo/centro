/* eslint-env mocha */

const chai = require( 'chai' );
const expect = chai.expect;
const utils = require( '../app/lib/utils' );

describe( 'Utils library', () => {

    before( () => {} );

    afterEach( () => {} );

    it( 'requires comprehensive testing', () => {
        return expect( true ).to.equal( true );
    } );

    describe( 'isSafePathSegment', () => {
        [ 'widgets', 'a.jpg', 'form_logo.png', 'my form', '..hidden', 'name..jpg' ].forEach( name => {
            it( `accepts "${name}"`, () => {
                expect( utils.isSafePathSegment( name ) ).to.equal( true );
            } );
        } );

        [ '', '.', '..', '../package.json', '../../etc/passwd', 'a/b', '..\\a', 'a\\b', 'a\0b', undefined, null, 1 ].forEach( name => {
            it( `refuses ${JSON.stringify( name )}`, () => {
                expect( utils.isSafePathSegment( name ) ).to.equal( false );
            } );
        } );
    } );

} );