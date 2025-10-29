import { gql } from '@apollo/client';

export const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        username
        email
      }
    }
  }
`;

export const REGISTER_MUTATION = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        username
        email
      }
    }
  }
`;

export const GET_ME_QUERY = gql`
  query GetMe {
    me {
      id
      username
      email
    }
  }
`;

export const GET_ALBUMS = gql`
  query GetMyAlbums {
    myAlbums {
      id
      title
      description
      coverPhotoUrl
      photoCount
      createdAt
      photos {
        id
        filename
        filePath
      }
    }
  }
`;

export const GET_PHOTOS_BY_ALBUM_QUERY = gql`
  query GetPhotosByAlbum($albumId: ID!) {
    photosByAlbum(albumId: $albumId) {
      id
      filename
      originalFilename
      title
      description
      latitude
      longitude
      hasLocation
      locationAddress
      takenAt
      createdAt
      fileSize
      mimeType
      width
      height
      album {
        id
        title
      }
      user {
        id
        username
      }
    }
  }
`;

export const CREATE_ALBUM_MUTATION = gql`
  mutation CreateAlbum($input: CreateAlbumInput!) {
    createAlbum(input: $input) {
      id
      title
      description
      isPublic
      createdAt
      updatedAt
    }
  }
`;

export const UPLOAD_PHOTO_MUTATION = gql`
  mutation UploadPhoto($file: Upload!, $albumId: ID!) {
    uploadPhoto(file: $file, albumId: $albumId) {
      id
      filename
      originalFilename
      filePath
      title
      description
      latitude
      longitude
      takenAt
      createdAt
      fileSize
      mimeType
      width
      height
      hasLocation
    }
  }
`;



// 댓글 관련 쿼리
export const GET_COMMENTS_QUERY = gql`
  query GetComments($photoId: ID!) {
    comments(photoId: $photoId) {
      id
      content
      createdAt
      updatedAt
      user {
        id
        username
        profileImageUrl
      }
    }
  }
`;

export const ADD_COMMENT_MUTATION = gql`
  mutation AddComment($photoId: ID!, $content: String!) {
    addComment(photoId: $photoId, content: $content) {
      id
      content
      createdAt
      updatedAt
      user {
        id
        username
        profileImageUrl
      }
    }
  }
`;

export const DELETE_COMMENT = gql`
  mutation DeleteComment($id: ID!) {
    deleteComment(id: $id)
  }
`;

// 새로운 쿼리 추가
export const REFRESH_TOKEN_MUTATION = gql`
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      token
      refreshToken
      user {
        id
        email
        username
        fullName
        profileImageUrl
        isActive
        emailVerified
        createdAt
      }
    }
  }
`;

export const GET_MY_ALBUMS_QUERY = gql`
  query GetMyAlbums {
    myAlbums {
      id
      title
      description
      isPublic
      coverPhotoUrl
      createdAt
      updatedAt
      photoCount
      photos {
        id
        filename
        filePath
        title
        description
        latitude
        longitude
        takenAt
        createdAt
        originalFilename
      }
      user {
        id
        username
      }
    }
  }
`;

export const GET_SHARED_ALBUMS_QUERY = gql`
  query GetSharedAlbums {
    sharedAlbums {
      id
      title
      description
      isPublic
      coverPhotoUrl
      createdAt
      updatedAt
      photoCount
      user {
        id
        username
      }
    }
  }
`;

export const UPDATE_PHOTO_MUTATION = gql`
  mutation UpdatePhoto($id: ID!, $input: UpdatePhotoInput!) {
    updatePhoto(id: $id, input: $input) {
      id
      title
      description
      tags
      updatedAt
    }
  }
`;

export const DELETE_PHOTO_MUTATION = gql`
  mutation DeletePhoto($id: ID!) {
    deletePhoto(id: $id) {
      id
    }
  }
`;

export const UPDATE_ALBUM_MUTATION = gql`
  mutation UpdateAlbum($id: ID!, $input: UpdateAlbumInput!) {
    updateAlbum(id: $id, input: $input) {
      id
      title
      description
      isPublic
      updatedAt
    }
  }
`;

export const DELETE_ALBUM_MUTATION = gql`
  mutation DeleteAlbum($id: ID!) {
    deleteAlbum(id: $id)
  }
`;

export const GET_PHOTOS = gql`
  query GetPhotos {
    photos {
      id
      filename
      title
      description
      latitude
      longitude
      hasLocation
      takenAt
      album {
        id
        title
      }
    }
  }
`;

export const GET_USER_PHOTOS = gql`
  query GetUserPhotos {
    userPhotos {
      id
      filename
      originalFilename
      title
      description
      latitude
      longitude
      hasLocation
      takenAt
      createdAt
      album {
        id
        title
        description
      }
    }
  }
`;

export const GET_USER_ALBUMS = gql`
  query GetUserAlbums {
    userAlbums {
      id
      title
      photos {
        id
        filename
        title
        takenAt
        createdAt
      }
    }
  }
`; 

export const GET_PHOTO_COMMENTS = gql`
  query GetPhotoComments($photoId: ID!) {
    photoComments(photoId: $photoId) {
      id
      content
      createdAt
      user {
        id
        username
      }
    }
  }
`;

export const CREATE_COMMENT = gql`
  mutation CreateComment($input: CreateCommentInput!) {
    createComment(input: $input) {
      id
      content
      createdAt
      user {
        id
        username
      }
    }
  }
`; 