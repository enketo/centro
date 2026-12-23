/* eslint-env mocha */

const fs = require( 'fs' );
const http = require( 'http' );
const path = require( 'path' );
const chai = require( 'chai' );
const expect = chai.expect;
const app = require( '../config/express' );

describe( 'Form controller', () => {
    let server;
    let baseUrl;

    before( done => {
        server = app.listen( 0, '127.0.0.1', () => {
            baseUrl = `http://127.0.0.1:${server.address().port}`;
            done();
        } );
    } );

    after( done => {
        server.close( done );
    } );

    const get = urlPath => fetch( baseUrl + urlPath, { signal: AbortSignal.timeout( 5000 ) } );

    describe( 'serving files from storage', () => {
        it( 'serves a form', async () => {
            const response = await get( '/form/widgets/form.xml' );

            expect( response.status ).to.equal( 200 );
            expect( response.headers.get( 'content-type' ) ).to.contain( 'text/xml' );
            expect( await response.text() ).to.contain( '<h:html' );
        } );

        it( 'serves a form media file', async () => {
            const response = await get( '/form/widgets/media/form_logo.png' );

            expect( response.status ).to.equal( 200 );
            expect( response.headers.get( 'content-type' ) ).to.equal( 'image/png' );
        } );

        it( 'serves a form manifest', async () => {
            const response = await get( '/form/widgets/manifest.xml' );

            expect( response.status ).to.equal( 200 );
            expect( await response.text() ).to.contain( 'form_logo.png' );
        } );

        it( 'returns 404 for a missing form', async () => {
            const response = await get( '/form/missing/form.xml' );

            expect( response.status ).to.equal( 404 );
        } );

        it( 'returns 404 for a missing media file', async () => {
            const response = await get( '/form/widgets/media/missing.png' );

            expect( response.status ).to.equal( 404 );
            expect( response.headers.get( 'content-type' ) ).to.contain( 'text/html' );
        } );

        it( 'returns an HTML 404 for a folder named like a media file', async () => {
            const folder = path.resolve( __dirname, '../storage/forms/widgets-media/test-folder.png' );
            fs.mkdirSync( folder );

            try {
                const response = await get( '/form/widgets/media/test-folder.png' );

                expect( response.status ).to.equal( 404 );
                expect( response.headers.get( 'content-type' ) ).to.contain( 'text/html' );
            } finally {
                fs.rmdirSync( folder );
            }
        } );

        it( 'returns 404 for the manifest of a missing form', async () => {
            const response = await get( '/form/missing/manifest.xml' );

            expect( response.status ).to.equal( 404 );
            expect( response.headers.get( 'content-type' ) ).to.contain( 'text/html' );
        } );

        it( 'returns 404 without server paths for a file name that is too long', async () => {
            const response = await get( `/form/widgets/media/${'a'.repeat( 300 )}` );
            const body = await response.text();

            expect( response.status ).to.equal( 404 );
            expect( body ).not.to.contain( 'storage' );
        } );

        it( 'returns 404 when the form id is used as a folder', async () => {
            const response = await get( '/form/widgets.xml/media/form_logo.png' );

            expect( response.status ).to.equal( 404 );
        } );
    } );

    describe( 'paths outside of the form storage', () => {
        const createReadStream = fs.createReadStream;
        let openedFiles;

        beforeEach( () => {
            openedFiles = [];
            fs.createReadStream = ( filePath, ...args ) => {
                openedFiles.push( filePath );
                return createReadStream( filePath, ...args );
            };
        } );

        afterEach( () => {
            fs.createReadStream = createReadStream;
        } );

        // Sends the path as written, while fetch would resolve ".." and "%2E%2E" first
        const getRaw = urlPath => new Promise( ( resolve, reject ) => {
            const options = {
                host: '127.0.0.1',
                port: server.address().port,
                path: urlPath,
                agent: false,
                signal: AbortSignal.timeout( 5000 )
            };

            http.get( options, response => {
                let body = '';

                response.setEncoding( 'utf8' );
                response.on( 'data', chunk => { body += chunk; } );
                response.on( 'end', () => resolve( { status: response.statusCode, body } ) );
                response.on( 'error', reject );
            } ).on( 'error', reject );
        } );

        [
            '/form/widgets/media/..%2F..%2F..%2Fpackage.json',
            '/form/widgets/media/..%5C..%5C..%5Cpackage.json',
            '/form/widgets/media/..',
            '/form/widgets/media/%2E%2E',
            '/form/..%2F..%2F..%2Fpackage/form.xml',
            '/form/..%2Fwidgets-media%2Fx/form.xml',
            '/form/..%2F..%2Fstorage%2Fforms%2Fwidgets/manifest.xml',
            '/form/..%2Fforms%2Fwidgets/media/form_logo.png',
            '/form/widgets%00/form.xml',
        ].forEach( urlPath => {
            it( `refuses ${urlPath}`, async () => {
                const { status, body } = await getRaw( urlPath );

                expect( status ).to.equal( 404 );
                expect( body ).not.to.contain( '"name": "centro"' );
                expect( openedFiles ).to.deep.equal( [] );
            } );
        } );
    } );
} );
