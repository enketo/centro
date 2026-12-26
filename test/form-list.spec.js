/* eslint-env mocha */

const { expect } = require( 'chai' );
const fs = require( 'fs' );
const libxmljs = require( 'libxmljs' );
const path = require( 'path' );
const formList = require( '../app/models/formList' );

describe( 'Form list', () => {
    const baseUrl = 'http://localhost/';
    const filename = 'list-test-' + process.pid;
    const id = 'survey-' + process.pid;
    const file = path.join( __dirname, '../storage/forms', filename + '.xml' );
    let created = false;

    before( () => {
        fs.writeFileSync( file, `<h:html xmlns:h="http://www.w3.org/1999/xhtml" xmlns="http://www.w3.org/2002/xforms">
            <h:head><h:title>Test</h:title><model><instance><data id="${id}"/></instance></model></h:head>
        </h:html>`, { flag: 'wx' } );
        created = true;
    } );

    after( () => {
        if ( created ) {
            fs.unlinkSync( file );
        }
    } );

    it( 'filters by the XML form ID and keeps the filename in the download URL', async () => {
        const list = await formList.get( baseUrl, id );
        const forms = list.root().childNodes();
        expect( forms ).to.have.length( 1 );
        expect( forms[ 0 ].toString() ).to.include( `<formID>${id}</formID>` );
        expect( forms[ 0 ].toString() ).to.include( `/form/${filename}/form.xml` );
    } );

    it( 'returns no forms when only the filename matches', async () => {
        const list = await formList.get( baseUrl, filename );
        expect( list.root().childNodes() ).to.be.empty;
    } );

    it( 'matches the raw form ID and escapes it once in the list', async () => {
        const specialFile = path.join( __dirname, '../storage/forms', filename + '-special.xml' );
        const formId = `ação & "風" ${process.pid}`;
        const encodedId = `ação &amp; &quot;風&quot; ${process.pid}`;
        const xml = fs.readFileSync( file, 'utf8' ).replace( id, encodedId );
        fs.writeFileSync( specialFile, xml, { flag: 'wx' } );
        try {
            const list = await formList.get( baseUrl, formId );
            const doc = libxmljs.parseXml( list.toString() );
            const ids = doc.find( '//*[local-name()="formID"]' ).map( node => node.text() );
            expect( ids ).to.deep.equal( [ formId ] );
        } finally {
            fs.unlinkSync( specialFile );
        }
    } );

    it( 'includes the form when no filter is supplied', async () => {
        const list = await formList.get( baseUrl );
        expect( list.toString() ).to.include( `<formID>${id}</formID>` );
    } );
} );
